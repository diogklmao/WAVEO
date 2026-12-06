/**
 * WAVEO — sessão atual no servidor.
 *
 * Devolve o utilizador verificado (`getUser()` confirma o token junto do
 * servidor Auth) ou `null` — tanto quando não há sessão como quando o
 * Supabase não está configurado. Nunca lança: as páginas de convidado
 * dependem disto para continuar a funcionar sem contas.
 */

import { cache } from "react";
import type { User } from "@supabase/supabase-js";
import { isSupabaseConfigured } from "./config";
import { createClient } from "./server";

export const getCurrentUser = cache(async (): Promise<User | null> => {
  if (!isSupabaseConfigured()) return null;
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) return null;
    return data.user;
  } catch {
    return null;
  }
});

/** Dados de sessão necessários à interface (cabeçalho, conta, preferências). */
export interface SessionProfile {
  userId: string | null;
  email: string | null;
  displayName: string | null;
  avatarUrl: string | null;
  defaultSpotSlug: string | null;
}

const EMPTY: SessionProfile = {
  userId: null,
  email: null,
  displayName: null,
  avatarUrl: null,
  defaultSpotSlug: null,
};

function metadataString(user: User, key: string): string | null {
  const value = user.user_metadata?.[key];
  return typeof value === "string" && value.length > 0 ? value : null;
}

/** Cache do pedido React, partilhada pelo cabeçalho e pelo painel de conta. */
export const readProfile = cache(async (userId: string) => {
  const supabase = await createClient();
  return supabase
    .from("profiles")
    .select("display_name, avatar_url, default_spot_slug")
    .eq("id", userId)
    .maybeSingle();
});

/**
 * Sessão + perfil, numa leitura por pedido (`cache`), partilhada pelo layout e
 * pelas páginas. Sem sessão (ou sem Supabase) devolve tudo `null`.
 *
 * Se a tabela `profiles` ainda não existir, a sessão continua a funcionar: o
 * nome e o avatar caem para os metadados do fornecedor (Google) e o resto fica
 * `null`. Uma migração em falta nunca deve partir o site.
 */
export const getSessionProfile = cache(async (): Promise<SessionProfile> => {
  const user = await getCurrentUser();
  if (!user) return EMPTY;

  const fromMetadata: SessionProfile = {
    userId: user.id,
    email: user.email ?? null,
    displayName: metadataString(user, "full_name") ?? metadataString(user, "name"),
    avatarUrl: metadataString(user, "avatar_url"),
    defaultSpotSlug: null,
  };

  try {
    const { data, error } = await readProfile(user.id);
    if (error || !data) return fromMetadata;
    return {
      userId: user.id,
      email: user.email ?? null,
      displayName: data.display_name ?? fromMetadata.displayName,
      avatarUrl: data.avatar_url ?? fromMetadata.avatarUrl,
      defaultSpotSlug: data.default_spot_slug ?? null,
    };
  } catch {
    return fromMetadata;
  }
});
