/**
 * WAVEO — avatar de perfil (Server Action).
 *
 * A imagem vai para o bucket público `avatars`, numa pasta com o uid do
 * utilizador. O RLS do Storage garante que ninguém escreve na pasta de outro;
 * o caminho é sempre construído no servidor a partir de `auth.uid()`.
 *
 * A tabela `profiles` guarda apenas o URL. Substituir a imagem reescreve o
 * mesmo objeto (upsert), pelo que não ficam ficheiros órfãos.
 *
 * Limites: 1 MB e JPEG/PNG/WebP — os mesmos que o bucket impõe, validados aqui
 * primeiro para dar uma mensagem útil em vez de um erro do Storage.
 */

"use server";

import { revalidatePath } from "next/cache";
import type { AuthResult } from "./actions";
import { isSupabaseConfigured } from "./config";
import { createClient } from "./server";

const MAX_BYTES = 1024 * 1024;

const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export async function uploadAvatar(
  _prev: AuthResult,
  formData: FormData,
): Promise<AuthResult> {
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      error: "As contas ainda não estão disponíveis neste ambiente.",
    };
  }

  const file = formData.get("avatar");
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, error: "Escolha uma imagem." };
  }
  const extension = EXTENSIONS[file.type];
  if (!extension) {
    return { ok: false, error: "Use uma imagem JPEG, PNG ou WebP." };
  }
  if (file.size > MAX_BYTES) {
    return { ok: false, error: "A imagem não pode exceder 1 MB." };
  }

  try {
    const supabase = await createClient();
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) {
      return { ok: false, error: "Sessão inexistente. Entre de novo." };
    }

    const path = `${auth.user.id}/avatar.${extension}`;
    const { error: uploadError } = await supabase.storage
      .from("avatars")
      .upload(path, await file.arrayBuffer(), {
        upsert: true,
        contentType: file.type,
        cacheControl: "3600",
      });
    if (uploadError) {
      return {
        ok: false,
        error: "Não foi possível carregar a imagem. Tente uma imagem mais pequena.",
      };
    }

    const { data: publicUrl } = supabase.storage.from("avatars").getPublicUrl(path);
    // O URL é o mesmo em cada substituição; o parâmetro força o browser a
    // buscar a versão nova em vez de mostrar a antiga em cache.
    const avatarUrl = `${publicUrl.publicUrl}?v=${Date.now()}`;

    const { error: profileError } = await supabase
      .from("profiles")
      .update({ avatar_url: avatarUrl, updated_at: new Date().toISOString() })
      .eq("id", auth.user.id);
    if (profileError) {
      return { ok: false, error: "A imagem foi carregada mas não foi possível guardar o perfil." };
    }

    revalidatePath("/conta");
    revalidatePath("/");
    return { ok: true };
  } catch {
    return { ok: false, error: "Não foi possível carregar a imagem." };
  }
}
