/**
 * WAVEO — favoritos no servidor (Server Actions).
 *
 * Espelho das funções de `src/lib/favourites.ts`, mas persistindo na tabela
 * `public.favourites` através do cliente autenticado. O RLS garante que cada
 * utilizador só toca nas suas linhas — o `user_id` nunca vem do cliente, é
 * sempre o da sessão verificada.
 */

"use server";

import { filterKnownSlugs, missingOnServer } from "./sync";
import { getCurrentUser } from "./session";
import { createClient } from "./server";

async function requireClient() {
  return createClient();
}

/** Lista de slugs favoritos do utilizador atual. Lista vazia se anónimo. */
export async function getServerFavourites(): Promise<string[]> {
  const user = await getCurrentUser();
  if (!user) return [];
  const supabase = await requireClient();
  const { data, error } = await supabase
    .from("favourites")
    .select("spot_slug")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });
  if (error || !data) return [];
  return filterKnownSlugs(data.map((row) => row.spot_slug));
}

/** Adiciona um favorito. Idempotente: repetir não duplica (chave primária). */
export async function addServerFavourite(slug: string): Promise<void> {
  const [valid] = filterKnownSlugs([slug]);
  if (!valid) return;
  const supabase = await requireClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error("Sessão inexistente.");
  const { error } = await supabase
    .from("favourites")
    .upsert(
      { user_id: auth.user.id, spot_slug: valid },
      { onConflict: "user_id,spot_slug", ignoreDuplicates: true },
    );
  if (error) throw new Error("Falha ao guardar o favorito.");
}

/** Remove um favorito. */
export async function removeServerFavourite(slug: string): Promise<void> {
  const supabase = await requireClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error("Sessão inexistente.");
  const { error } = await supabase
    .from("favourites")
    .delete()
    .eq("user_id", auth.user.id)
    .eq("spot_slug", slug);
  if (error) throw new Error("Falha ao remover o favorito.");
}

/**
 * Migração guest→conta: une os favoritos locais aos do servidor.
 *
 * Só insere o que falta (união, sem apagar nada). Devolve quantos slugs
 * válidos foram recebidos e quantos foram efetivamente inseridos — o
 * chamador só deve limpar o `localStorage` quando esta ação resolve sem
 * erro, para nunca haver perda de dados.
 */
export async function syncGuestFavourites(
  slugs: readonly unknown[],
): Promise<{ received: number; inserted: number }> {
  const valid = filterKnownSlugs(slugs);
  const supabase = await requireClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error("Sessão inexistente.");
  if (valid.length === 0) return { received: 0, inserted: 0 };

  const { data: existing, error: readError } = await supabase
    .from("favourites")
    .select("spot_slug")
    .eq("user_id", auth.user.id);
  if (readError) throw new Error("Falha ao ler favoritos.");
  const missing = missingOnServer(
    valid,
    existing ? existing.map((row) => row.spot_slug) : [],
  );
  if (missing.length === 0) return { received: valid.length, inserted: 0 };

  const { data, error } = await supabase.from("favourites")
    .upsert(missing.map((spot_slug) => ({ user_id: auth.user!.id, spot_slug })), {
      onConflict: "user_id,spot_slug",
      ignoreDuplicates: true,
    })
    .select("spot_slug");
  if (error) throw new Error("Falha ao guardar favoritos.");
  return { received: valid.length, inserted: data.length };
}
