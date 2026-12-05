/**
 * GET /auth/confirm
 *
 * Troca o código PKCE (registo, recuperação, OAuth) por uma sessão. O
 * parâmetro `next` é validado como caminho interno para evitar
 * redirecionamentos abertos. A migração dos favoritos de convidado acontece
 * na página de destino (que corre no browser, onde está o `localStorage`).
 */

import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

import { authReturnPath } from "@/lib/supabase/redirect";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const next = authReturnPath(searchParams.get("next"));
  const providerError = searchParams.get("error");

  // O fornecedor (Google) pode recusar ou o utilizador cancelar: volta com
  // `error` em vez de `code`. O cancelamento não é uma falha a assustar.
  if (providerError) {
    const reason = providerError === "access_denied" ? "oauth_cancelado" : "oauth";
    redirect(`/entrar?erro=${reason}&next=${encodeURIComponent(next)}`);
  }

  if (code && isSupabaseConfigured()) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) redirect(next);
  }

  // Sem código ou troca falhada: a página de destino explica (ex.: link
  // expirado) em vez de mostrar um erro genérico.
  redirect(`/entrar?erro=link&next=${encodeURIComponent(next)}`);
}
