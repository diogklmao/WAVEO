/**
 * WAVEO — definir nova palavra-passe.
 *
 * Destino do link de recuperação (`/auth/confirm?next=/conta/repor`): nessa
 * altura já há sessão de recuperação, pelo que esta página exige sessão.
 * Sem sessão (link expirado), indica como pedir outro.
 */

import type { Metadata } from "next";
import Link from "next/link";
import { ResetForm } from "./form";
import { AuthCard } from "@/components/auth/AuthForm";
import { AuthUnavailable } from "@/components/auth/AuthUnavailable";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getCurrentUser } from "@/lib/supabase/session";

export const metadata: Metadata = {
  title: "Nova palavra-passe",
  description: "Defina uma nova palavra-passe para a sua conta WAVEO.",
};

export default async function ReporPage() {
  if (!isSupabaseConfigured()) {
    return <AuthUnavailable eyebrow="Conta WAVEO" title="Nova palavra-passe" />;
  }
  const user = await getCurrentUser();

  if (!user) {
    return (
      <AuthCard
        eyebrow="Conta WAVEO"
        title="Link inválido ou expirado"
        description="Os links de recuperação só funcionam uma vez e durante pouco tempo. Peça um novo e tente de novo."
      >
        <Link
          href="/recuperar"
          className="account-submit"
        >
          Pedir novo link
        </Link>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      eyebrow="Conta WAVEO"
      title="Nova palavra-passe"
      description="Escolha uma palavra-passe com pelo menos 8 caracteres."
    >
      <ResetForm />
    </AuthCard>
  );
}
