import { expect, it } from "vitest";
import { authReturnPath } from "@/lib/supabase/redirect";

it("mantém o destino interno com os filtros da previsão", () => {
  expect(authReturnPath("/spots?buscar=Peniche#previsao")).toBe("/spots?buscar=Peniche#previsao");
  expect(authReturnPath("/conta/repor")).toBe("/conta/repor");
});

it("usa a conta como destino de recurso", () => {
  for (const value of [undefined, "", "https://example.org/", "//example.org/"]) {
    expect(authReturnPath(value)).toBe("/conta");
  }
});
