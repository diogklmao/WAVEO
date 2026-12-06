/**
 * WAVEO — middleware.
 *
 * Única responsabilidade: refrescar a sessão Supabase. Não protege rotas
 * (só `/conta` exige sessão, e fá-lo na própria página) para que os
 * convidados nunca sejam redirecionados.
 */

import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  matcher: [
    /*
     * As APIs públicas de previsão e diagnóstico não precisam da sessão.
     */
    "/((?!_next/static|_next/image|favicon.ico|api/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|woff2)$).*)",
  ],
};
