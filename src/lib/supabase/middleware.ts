/**
 * WAVEO — refresco de sessão no middleware.
 *
 * O middleware corre antes de cada pedido e refresca o token quando está
 * quase a expirar, mantendo o utilizador autenticado. Não faz mais nada:
 * redirecionamentos de proteção vivem nas próprias páginas (só `/conta`
 * exige sessão; todo o resto é acessível a convidados).
 */

import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabasePublishableKey, supabaseUrl } from "./config";

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const url = supabaseUrl();
  const key = supabasePublishableKey();
  // Sem configuração não há sessão para refrescar: passa sem tocar.
  if (!url || !key) return response;

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        const next = NextResponse.next({ request });
        for (const cookie of response.cookies.getAll()) next.cookies.set(cookie);
        for (const name of ["Cache-Control", "Expires", "Pragma"]) {
          const value = response.headers.get(name);
          if (value) next.headers.set(name, value);
        }
        response = next;
        for (const [name, value] of Object.entries(headers)) response.headers.set(name, value);
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
      },
    },
  });

  // Refresca a sessão se o token estiver perto de expirar. Não confere
  // identidade aqui — isso faz-se com `getUser()` nas páginas e ações.
  await supabase.auth.getClaims();

  return response;
}
