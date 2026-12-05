/**
 * WAVEO — favoritos.
 *
 * Sem sessão, os favoritos são guardados no `localStorage` do browser.
 * Com sessão, vivem na tabela `favourites` do Supabase (ver
 * `src/lib/supabase/favourites-server.ts`) e este módulo serve apenas a
 * migração inicial. Sem sessão, isto significa o que a interface assume
 * explicitamente: favoritos locais a este dispositivo e browser, sem
 * sincronização e irrecuperáveis se os dados do site forem apagados.
 *
 * Todas as operações de `localStorage` estão protegidas: em janelas privadas,
 * com armazenamento bloqueado ou em pré-visualizações, o acesso pode lançar.
 * Nesses casos a aplicação funciona normalmente, apenas sem persistência.
 */

export const FAVOURITES_STORAGE_KEY = "waveo:favoritos:v1";

const EMPTY: readonly string[] = Object.freeze([]);

function storage(): Storage | null {
  try {
    if (typeof window === "undefined") return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

export function isStorageAvailable(): boolean {
  return storage() !== null;
}

/** Lê os favoritos guardados. Devolve sempre um array, mesmo em caso de erro. */
export function readFavourites(): string[] {
  const store = storage();
  if (!store) return [...EMPTY];
  try {
    const raw = store.getItem(FAVOURITES_STORAGE_KEY);
    if (!raw) return [...EMPTY];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [...EMPTY];
    return parsed.filter((v): v is string => typeof v === "string");
  } catch {
    return [...EMPTY];
  }
}

/** Escreve os favoritos. Falha em silêncio se o armazenamento não existir. */
export function writeFavourites(slugs: readonly string[]): void {
  const store = storage();
  if (!store) return;
  try {
    store.setItem(FAVOURITES_STORAGE_KEY, JSON.stringify([...new Set(slugs)]));
  } catch {
    // Quota excedida ou armazenamento bloqueado: a aplicação continua sem
    // persistir, o que é preferível a rebentar.
  }
}

export function addFavourite(slug: string): string[] {
  const next = [...new Set([...readFavourites(), slug])];
  writeFavourites(next);
  return next;
}

export function removeFavourite(slug: string): string[] {
  const next = readFavourites().filter((s) => s !== slug);
  writeFavourites(next);
  return next;
}

export function toggleFavourite(slug: string): string[] {
  const current = readFavourites();
  return current.includes(slug) ? removeFavourite(slug) : addFavourite(slug);
}

/**
 * Limpa os favoritos locais. Usado APENAS após a migração para a conta ter
 * sido confirmada pelo servidor — nunca antes, para não haver perda de dados.
 */
export function removeMigratedFavourites(migrated: readonly string[]): void {
  const remaining = readFavourites().filter((slug) => !migrated.includes(slug));
  writeFavourites(remaining);
}
