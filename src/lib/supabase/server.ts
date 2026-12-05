/**
 * WAVEO — cliente Supabase para o servidor.
 *
 * Para Server Components, Server Actions e Route Handlers. Os cookies são
 * lidos e escritos através de `next/headers`; a escrita pode falhar quando
 * chamada a partir de um Server Component em renderização — nesse caso o
 * middleware trata de refrescar a sessão, pelo que o erro é ignorado de
 * propósito (padrão oficial do `@supabase/ssr`).
 */

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { supabasePublishableKey, supabaseUrl } from "./config";

export async function createClient() {
  const url = supabaseUrl();
  const key = supabasePublishableKey();
  if (!url || !key) {
    throw new Error(
      "Supabase não configurado: defina NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.",
    );
  }
  const cookieStore = await cookies();

  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // Chamado a partir de um Server Component: o middleware refresca.
        }
      },
    },
  });
}
