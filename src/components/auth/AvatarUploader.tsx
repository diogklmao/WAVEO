"use client";

/**
 * WAVEO — fotografia de perfil.
 *
 * O ficheiro é validado no servidor (tipo e tamanho) e enviado para o bucket
 * `avatars`, na pasta do próprio utilizador. Este componente só trata do
 * formulário e do estado; a autorização é toda do servidor.
 *
 * A imagem anterior é substituída no mesmo caminho, pelo que trocar de
 * fotografia não acumula ficheiros.
 */

import Image from "next/image";
import { useActionState } from "react";
import { AuthError, AuthSuccess, authSubmitClassName } from "./AuthForm";
import { uploadAvatar } from "@/lib/supabase/avatar";
import type { AuthResult } from "@/lib/supabase/actions";

const INITIAL: AuthResult = { ok: false };

export function AvatarUploader({
  avatarUrl,
  initial,
}: {
  avatarUrl: string | null;
  /** Inicial mostrada quando ainda não há fotografia. */
  initial: string;
}) {
  const [state, action, pending] = useActionState(uploadAvatar, INITIAL);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-4">
        <span className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-full border border-white/25 bg-white/10 text-xl font-bold text-white">
          {avatarUrl ? (
            <Image
              src={avatarUrl}
              alt="Fotografia de perfil"
              width={64}
              height={64}
              unoptimized
              className="size-16 object-cover"
            />
          ) : (
            <span aria-hidden="true">{initial}</span>
          )}
        </span>

        <form action={action} className="flex min-w-0 flex-1 flex-col gap-2">
          <label
            htmlFor="avatar"
            className="text-[0.6875rem] font-semibold tracking-[0.1em] text-white/60 uppercase"
          >
            {avatarUrl ? "Alterar fotografia" : "Adicionar fotografia"}
          </label>
          <input
            id="avatar"
            name="avatar"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            required
            aria-describedby="avatar-help"
            className="block w-full cursor-pointer rounded-xl border border-white/20 bg-white/10 text-xs text-white/70 file:mr-3 file:cursor-pointer file:border-0 file:bg-white/15 file:px-3 file:py-2.5 file:text-xs file:font-semibold file:text-white hover:file:bg-white/25"
          />
          <p id="avatar-help" className="text-xs text-white/55">
            JPEG, PNG ou WebP, até 1 MB. A imagem é pública.
          </p>
          <button type="submit" disabled={pending} className={authSubmitClassName}>
            {pending ? "A carregar…" : "Carregar fotografia"}
          </button>
        </form>
      </div>

      <AuthError message={!state.ok ? (state.error ?? null) : null} />
      <AuthSuccess message={state.ok ? "Fotografia atualizada." : null} />
    </div>
  );
}
