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
      description="Contas indisponíveis. Pode consultar a previsão e guardar praias neste navegador."
    >
      <p className="account-note">
        <span className="mt-0.5 shrink-0 text-cyan-200">
          <IconInfo size={16} />
        </span>
        Quando as contas estiverem disponíveis, os seus favoritos serão sincronizados ao entrar.
      </p>
      <Link
        href="/"
        className="account-submit"
      >
        Consultar a previsão
      </Link>
    </AuthCard>
  );
}
