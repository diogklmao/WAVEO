/**
 * WAVEO — configuração do Supabase.
 *
 * As contas são opcionais: sem estas variáveis a aplicação funciona
 * integralmente em modo convidado (favoritos no `localStorage`). Por isso a
 * disponibilidade é verificada explicitamente em vez de se lançar — as páginas
 * de autenticação mostram um estado "indisponível" em vez de rebentar.
 */

export function supabaseUrl(): string | null {
  const value = process.env.NEXT_PUBLIC_SUPABASE_URL;
  return value && value.length > 0 ? value : null;
}

export function supabasePublishableKey(): string | null {
  const value = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  return value && value.length > 0 ? value : null;
}

/** `true` quando há credenciais para falar com o Supabase. */
export function isSupabaseConfigured(): boolean {
  return supabaseUrl() !== null && supabasePublishableKey() !== null;
}
