/**
 * WAVEO — entrar.
 *
 * Se já houver sessão, não há nada para fazer aqui: segue para a conta.
 * O formulário usa `useActionState` com a Server Action `signIn`.
 */

import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "./form";
import { AuthCard, AuthDivider } from "@/components/auth/AuthForm";
import { AuthUnavailable } from "@/components/auth/AuthUnavailable";
import { GoogleButton } from "@/components/auth/GoogleButton";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getCurrentUser } from "@/lib/supabase/session";
import { authReturnPath } from "@/lib/supabase/redirect";

export const metadata: Metadata = {
  title: "Entrar",
  description: "Entre na sua conta WAVEO para sincronizar favoritos entre dispositivos.",
};

const LINK_ERRORS: Record<string, string> = {
  link: "O link expirou ou já foi usado. Peça um novo email e tente de novo.",
  oauth:
    "Não foi possível concluir a entrada com o Google. Tente de novo ou use email e palavra-passe.",
  oauth_cancelado: "Entrada com o Google cancelada. Pode continuar como convidado.",
};

export default async function EntrarPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (!isSupabaseConfigured()) {
    return <AuthUnavailable eyebrow="Conta WAVEO" title="Entrar" />;
  }
  if (await getCurrentUser()) redirect("/conta");

  const params = await searchParams;
  const raw = params.erro;
  const code = Array.isArray(raw) ? raw[0] : raw;
  const linkError = code && Object.hasOwn(LINK_ERRORS, code) ? LINK_ERRORS[code] ?? null : null;

  const rawNext = params.next;
  const next = Array.isArray(rawNext) ? rawNext[0] : rawNext;
  const safeNext = authReturnPath(next);

  return (
    <AuthCard
      eyebrow="Conta WAVEO"
      title="Entrar"
      description="A conta é opcional e serve para guardar favoritos entre dispositivos. Sem conta, tudo continua a funcionar neste browser."
    >
      <GoogleButton next={safeNext} />
      <AuthDivider />
      <LoginForm linkError={linkError} next={safeNext} />
      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-white/12 pt-4 text-xs">
        <Link
          href="/recuperar"
          className="text-white/65 underline-offset-4 transition-colors hover:text-white hover:underline"
        >
          Esqueci a palavra-passe
        </Link>
        <Link
          href="/registar"
          className="font-semibold text-cyan-100 underline-offset-4 transition-colors hover:text-white hover:underline"
        >
          Criar conta
        </Link>
      </div>
    </AuthCard>
  );
}
