/**
 * WAVEO — testes da fusão de favoritos guest→conta.
 *
 * A migração é uma união: nada se apaga, duplicados são impossíveis e slugs
 * desconhecidos são descartados sem partir a sincronização.
 */

import { afterEach, describe, expect, it, vi } from "vitest";
import { addFavourite, readFavourites, removeMigratedFavourites } from "@/lib/favourites";
import { filterKnownSlugs, missingOnServer } from "@/lib/supabase/sync";

afterEach(() => vi.unstubAllGlobals());

it("preserva um favorito adicionado enquanto a migração aguarda o servidor", () => {
  const items = new Map<string, string>();
  vi.stubGlobal("window", { localStorage: {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => items.set(key, value),
  } });
  addFavourite("peniche");
  const migrated = readFavourites();
  addFavourite("espinho");
  removeMigratedFavourites(migrated);
  expect(readFavourites()).toEqual(["espinho"]);
});

describe("filterKnownSlugs", () => {
  it("mantém slugs conhecidos pela ordem, sem repetições", () => {
    expect(filterKnownSlugs(["peniche", "espinho", "peniche"])).toEqual([
      "peniche",
      "espinho",
    ]);
  });

  it("descarta slugs desconhecidos e valores que não são strings", () => {
    expect(
      filterKnownSlugs(["peniche", "praia-que-nao-existe", 42, null, undefined, ""]),
    ).toEqual(["peniche"]);
  });

  it("devolve lista vazia para entrada vazia", () => {
    expect(filterKnownSlugs([])).toEqual([]);
  });
});

describe("missingOnServer", () => {
  it("devolve só os slugs que faltam no servidor", () => {
    expect(missingOnServer(["peniche", "espinho", "ericeira"], ["espinho"])).toEqual([
      "peniche",
      "ericeira",
    ]);
  });

  it("devolve vazio quando o servidor já tem tudo (migração idempotente)", () => {
    expect(missingOnServer(["peniche"], ["peniche", "espinho"])).toEqual([]);
  });
});
