/**
 * WAVEO — criar conta.
 *
 * Após o registo, o Supabase envia o email de confirmação (quando ativo no
 * painel); a sessão só existe depois do clique. O formulário informa isso
 * em vez de fingir que a conta está pronta.
 */

import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { RegisterForm } from "./form";
import { AuthCard, AuthDivider } from "@/components/auth/AuthForm";
import { AuthUnavailable } from "@/components/auth/AuthUnavailable";
import { GoogleButton } from "@/components/auth/GoogleButton";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getCurrentUser } from "@/lib/supabase/session";

export const metadata: Metadata = {
  title: "Criar conta",
  description: "Crie uma conta WAVEO para sincronizar favoritos entre dispositivos.",
};

export default async function RegistarPage() {
  if (!isSupabaseConfigured()) {
    return <AuthUnavailable eyebrow="Conta WAVEO" title="Criar conta" />;
  }
  if (await getCurrentUser()) redirect("/conta");

  return (
    <AuthCard
      eyebrow="Conta WAVEO"
      title="Criar conta"
      description="Email e palavra-passe chegam. Os favoritos deste browser são levados para a conta automaticamente após a confirmação."
    >
      <GoogleButton next="/conta" />
      <AuthDivider />
      <RegisterForm />
      <p className="mt-5 border-t border-white/12 pt-4 text-center text-xs text-white/60">
        Já tem conta?{" "}
        <Link
          href="/entrar"
          className="font-semibold text-cyan-100 underline-offset-4 transition-colors hover:text-white hover:underline"
        >
          Entrar
        </Link>
      </p>
    </AuthCard>
  );
}
