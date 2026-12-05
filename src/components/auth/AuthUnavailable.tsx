/**
 * WAVEO — contas indisponíveis.
 *
 * Quando o Supabase não está configurado, as páginas de autenticação mostram
 * isto em vez de formulários que falhariam sempre. A aplicação continua
 * totalmente utilizável como convidado.
 */

import Link from "next/link";
import { IconInfo } from "@/components/icons";
import { AuthCard } from "./AuthForm";

export function AuthUnavailable({
  eyebrow,
  title,
}: {
  eyebrow: string;
  title: string;
}) {
  return (
    <AuthCard
      eyebrow={eyebrow}
      title={title}
      description="As contas ainda não foram ativadas neste ambiente. Pode continuar a usar a WAVEO como convidado — os favoritos ficam guardados neste browser."
    >
      <p className="flex items-start gap-2.5 rounded-xl border border-white/15 bg-white/8 px-3.5 py-3 text-sm leading-relaxed text-white/70">
        <span className="mt-0.5 shrink-0 text-cyan-200">
          <IconInfo size={16} />
        </span>
        Quando as contas forem ativadas, os favoritos deste browser passam
        automaticamente para a conta.
      </p>
      <Link
        href="/"
        className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-medium text-white/85 transition-all hover:text-white active:scale-[0.98]"
      >
        Voltar ao início
      </Link>
    </AuthCard>
  );
}
