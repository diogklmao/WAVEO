/**
 * WAVEO — recuperar palavra-passe.
 *
 * Pede o link de recuperação. A resposta é sempre a mesma, tenha o email
 * conta ou não — revelar que emails existem seria uma fuga de informação.
 */

import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { RecoveryForm } from "./form";
import { AuthCard } from "@/components/auth/AuthForm";
import { AuthUnavailable } from "@/components/auth/AuthUnavailable";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getCurrentUser } from "@/lib/supabase/session";

export const metadata: Metadata = {
  title: "Recuperar palavra-passe",
  description: "Receba um link para definir uma nova palavra-passe da sua conta WAVEO.",
};

export default async function RecuperarPage() {
  if (!isSupabaseConfigured()) {
    return <AuthUnavailable eyebrow="Conta WAVEO" title="Recuperar palavra-passe" />;
  }
  if (await getCurrentUser()) redirect("/conta");

  return (
    <AuthCard
      eyebrow="Conta WAVEO"
      title="Recuperar palavra-passe"
      description="Enviamos um link para o seu email. O link expira ao fim de pouco tempo e só pode ser usado uma vez."
    >
      <RecoveryForm />
      <p className="mt-5 border-t border-white/12 pt-4 text-center text-xs text-white/60">
        Lembrou-se?{" "}
        <Link
          href="/entrar"
          className="font-semibold text-cyan-100 underline-offset-4 transition-colors hover:text-white hover:underline"
        >
          Voltar a entrar
        </Link>
      </p>
    </AuthCard>
  );
}
