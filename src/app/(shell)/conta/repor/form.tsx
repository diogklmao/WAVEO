"use client";

/**
 * WAVEO — formulário de nova palavra-passe.
 */

import { useRouter } from "next/navigation";
import { useActionState, useEffect } from "react";
import {
  AuthError,
  AuthField,
  authInputClassName,
  authSubmitClassName,
} from "@/components/auth/AuthForm";
import { updatePassword, type AuthResult } from "@/lib/supabase/actions";

const INITIAL: AuthResult = { ok: false };

export function ResetForm() {
  const router = useRouter();
  const [state, action, pending] = useActionState(updatePassword, INITIAL);

  useEffect(() => {
    if (state.ok) router.replace("/conta");
  }, [state.ok, router]);

  return (
    <form action={action} className="flex flex-col gap-4">
      <AuthError message={!state.ok ? (state.error ?? null) : null} />
      <AuthField id="password" label="Nova palavra-passe">
        <input
          id="password"
          name="password"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          placeholder="Mínimo 8 caracteres"
          className={authInputClassName}
        />
      </AuthField>
      <AuthField id="confirm" label="Repetir palavra-passe">
        <input
          id="confirm"
          name="confirm"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          placeholder="Repita a palavra-passe"
          className={authInputClassName}
        />
      </AuthField>
      <button type="submit" disabled={pending} className={authSubmitClassName}>
        {pending ? "A guardar…" : "Guardar nova palavra-passe"}
      </button>
    </form>
  );
}
