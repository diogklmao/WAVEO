/** Resolve o destino de regresso da autenticação dentro da aplicação. */
export function authReturnPath(value: unknown): string {
  const fallback = "/conta";
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//")) {
    return fallback;
  }
  const origin = "https://waveo.invalid";
  try {
    const url = new URL(value, origin);
    if (url.origin !== origin || url.pathname.startsWith("//")) return fallback;
    return url.pathname + url.search + url.hash;
  } catch {
    return fallback;
  }
}
