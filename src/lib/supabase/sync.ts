/**
 * WAVEO — fusão de favoritos de convidado (lógica pura, testável).
 *
 * A migração guest→conta é uma UNIÃO: os slugs locais válidos juntam-se aos
 * que já estão no servidor. Nada é apagado de nenhum dos lados, e slugs
 * desconhecidos (praias removidas ou renomeadas) são descartados em silêncio
 * para nunca partirem a sincronização.
 */

import { isKnownSpotSlug } from "@/lib/spots";

/**
 * Filtra e deduplica uma lista de slugs vindos do `localStorage`.
 * Devolve apenas slugs de spots conhecidos, sem repetições, pela ordem dada.
 */
export function filterKnownSlugs(slugs: readonly unknown[]): string[] {
  const seen = new Set<string>();
  const valid: string[] = [];
  for (const slug of slugs) {
    if (typeof slug !== "string") continue;
    if (!isKnownSpotSlug(slug)) continue;
    if (seen.has(slug)) continue;
    seen.add(slug);
    valid.push(slug);
  }
  return valid;
}

/**
 * Calcula os slugs que faltam no servidor (os que a migração vai inserir).
 * Operação sobre conjuntos — a ordem não importa para o resultado.
 */
export function missingOnServer(
  local: readonly string[],
  server: readonly string[],
): string[] {
  const onServer = new Set(server);
  return local.filter((slug) => !onServer.has(slug));
}
