import { beforeEach, expect, it, vi } from "vitest";
import { signIn } from "@/lib/supabase/actions";

const { authenticate, redirect } = vi.hoisted(() => ({
  authenticate: vi.fn(),
  redirect: vi.fn((path: string) => { throw new Error(`redirect ${path}`); }),
}));

vi.mock("next/navigation", () => ({ redirect }));
vi.mock("@/lib/supabase/config", () => ({ isSupabaseConfigured: () => true }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ auth: { signInWithPassword: authenticate } }),
}));

function credentials() {
  const form = new FormData();
  form.set("email", "surf@example.org");
  form.set("password", "test-password");
  form.set("next", "/favoritos");
  return form;
}

beforeEach(() => vi.clearAllMocks());

it("regressa aos favoritos após autenticação confirmada", async () => {
  authenticate.mockResolvedValue({ error: null });
  await expect(signIn({ ok: false }, credentials())).rejects.toThrow("redirect /favoritos");
});

it("mantém o formulário quando o fornecedor recusa as credenciais", async () => {
  authenticate.mockResolvedValue({ error: new Error("Invalid login credentials") });
  expect(await signIn({ ok: false }, credentials())).toEqual({
    ok: false, error: "Email ou palavra-passe incorretos.",
  });
  expect(redirect).not.toHaveBeenCalled();
});
