"use client";

/**
 * WAVEO — cliente Supabase para o browser.
 *
 * Usado apenas em Client Components que precisem de falar com o Auth (por
 * exemplo, terminar sessão a partir de um botão). A leitura de dados
 * faz-se no servidor; este cliente existe para as poucas ações que partem
 * de interação direta.
 */

import { createBrowserClient } from "@supabase/ssr";
import { supabasePublishableKey, supabaseUrl } from "./config";

export function createClient() {
  const url = supabaseUrl();
  const key = supabasePublishableKey();
  if (!url || !key) {
    throw new Error(
      "Supabase não configurado: defina NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.",
    );
  }
  return createBrowserClient(url, key);
}
