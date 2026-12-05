/**
 * WAVEO — ações de autenticação (Server Actions).
 *
 * Todas devolvem `{ ok: true }` ou `{ ok: false, error }` com mensagens em
 * pt-PT prontas a mostrar — nunca expõem detalhes internos do fornecedor.
 */

"use server";

import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "./config";
import { createClient } from "./server";
import { authReturnPath } from "./redirect";

export interface AuthResult {
  ok: boolean;
  error?: string;
}

const UNAVAILABLE: AuthResult = {
  ok: false,
  error: "As contas ainda não estão disponíveis. Pode continuar como convidado.",
};

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

/** Traduz erros do Supabase Auth para mensagens seguras em pt-PT. */
function toMessage(error: unknown, fallback: string): string {
  if (error instanceof Error) {
    const message = error.message.toLowerCase();
    if (message.includes("invalid login credentials")) {
      return "Email ou palavra-passe incorretos.";
    }
    if (message.includes("user already registered")) {
      return "Este email já tem conta. Tente entrar.";
    }
    if (message.includes("email not confirmed")) {
      return "Confirme o email antes de entrar. Verifique a caixa de entrada.";
    }
    if (message.includes("password") && message.includes("short")) {
      return "A palavra-passe deve ter pelo menos 8 caracteres.";
    }
    if (message.includes("rate limit") || message.includes("too many")) {
      return "Demasiadas tentativas. Aguarde uns minutos e tente de novo.";
    }
  }
  return fallback;
}

function siteUrl(): string {
  const base =
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000");
  return base.replace(/\/$/, "");
}

export async function signUp(
  _prev: AuthResult,
  formData: FormData,
): Promise<AuthResult> {
  if (!isSupabaseConfigured()) return UNAVAILABLE;
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const displayName = String(formData.get("displayName") ?? "").trim().slice(0, 60);

  if (!isValidEmail(email)) return { ok: false, error: "Indique um email válido." };
  if (password.length < 8) {
    return { ok: false, error: "A palavra-passe deve ter pelo menos 8 caracteres." };
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: displayName ? { display_name: displayName } : undefined,
        emailRedirectTo: `${siteUrl()}/auth/confirm?next=/conta`,
      },
    });
    if (error) return { ok: false, error: toMessage(error, "Não foi possível criar a conta.") };
    return { ok: true };
  } catch (error) {
    return { ok: false, error: toMessage(error, "Não foi possível criar a conta.") };
  }
}

export async function signIn(
  _prev: AuthResult,
  formData: FormData,
): Promise<AuthResult> {
  if (!isSupabaseConfigured()) return UNAVAILABLE;
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!isValidEmail(email)) return { ok: false, error: "Indique um email válido." };
  if (password.length === 0) return { ok: false, error: "Indique a palavra-passe." };

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { ok: false, error: toMessage(error, "Não foi possível entrar.") };
  } catch (error) {
    return { ok: false, error: toMessage(error, "Não foi possível entrar.") };
  }
  redirect(authReturnPath(formData.get("next")));
}

/**
 * Entrada com Google.
 *
 * O Supabase devolve o URL do fornecedor (com o `code_verifier` guardado nos
 * cookies do servidor); o browser segue para lá e volta a `/auth/confirm`, que
 * troca o código por uma sessão. Se o fornecedor ainda não estiver ligado no
 * painel do Supabase, a mensagem di-lo em vez de um erro genérico.
 */
export async function signInWithGoogle(
  _prev: AuthResult,
  formData: FormData,
): Promise<AuthResult> {
  if (!isSupabaseConfigured()) return UNAVAILABLE;
  const next = authReturnPath(formData.get("next"));

  let providerUrl: string | null = null;
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${siteUrl()}/auth/confirm?next=${encodeURIComponent(next)}`,
        queryParams: { prompt: "select_account" },
      },
    });
    if (error || !data.url) {
      const detail = error?.message.toLowerCase() ?? "";
      return {
        ok: false,
        error: detail.includes("provider is not enabled")
          ? "O acesso com Google ainda não está ativado neste ambiente. Use email e palavra-passe ou continue como convidado."
          : "Não foi possível iniciar a sessão com o Google. Tente de novo.",
      };
    }
    providerUrl = data.url;
  } catch {
    return {
      ok: false,
      error: "Não foi possível iniciar a sessão com o Google. Tente de novo.",
    };
  }

  if (!providerUrl) {
    return { ok: false, error: "Não foi possível iniciar a sessão com o Google." };
  }
  redirect(providerUrl);
}

export async function requestPasswordReset(
  _prev: AuthResult,
  formData: FormData,
): Promise<AuthResult> {
  if (!isSupabaseConfigured()) return UNAVAILABLE;
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!isValidEmail(email)) return { ok: false, error: "Indique um email válido." };

  try {
    const supabase = await createClient();
    // Resposta sempre positiva para não revelar que emails têm conta.
    await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${siteUrl()}/auth/confirm?next=/conta/repor`,
    });
    return { ok: true };
  } catch {
    return { ok: true };
  }
}

export async function updatePassword(
  _prev: AuthResult,
  formData: FormData,
): Promise<AuthResult> {
  if (!isSupabaseConfigured()) return UNAVAILABLE;
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  if (password.length < 8) {
    return { ok: false, error: "A palavra-passe deve ter pelo menos 8 caracteres." };
  }
  if (password !== confirm) {
    return { ok: false, error: "As palavras-passe não coincidem." };
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      return { ok: false, error: "A ligação expirou. Peça um novo link de recuperação." };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: "A ligação expirou. Peça um novo link de recuperação." };
  }
}

export async function updateProfile(
  _prev: AuthResult,
  formData: FormData,
): Promise<AuthResult> {
  if (!isSupabaseConfigured()) return UNAVAILABLE;
  const displayName = String(formData.get("displayName") ?? "").trim().slice(0, 60);
  const defaultSpot = String(formData.get("defaultSpot") ?? "").trim();

  try {
    const supabase = await createClient();
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) return { ok: false, error: "Sessão inexistente. Entre de novo." };
    const { error } = await supabase
      .from("profiles")
      .update({
        display_name: displayName.length > 0 ? displayName : null,
        default_spot_slug: defaultSpot.length > 0 ? defaultSpot : null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", auth.user.id);
    if (error) return { ok: false, error: "Não foi possível guardar o perfil." };
    return { ok: true };
  } catch {
    return { ok: false, error: "Não foi possível guardar o perfil." };
  }
}

export async function signOut(): Promise<void> {
  if (!isSupabaseConfigured()) redirect("/");
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
