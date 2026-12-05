"use client";

/**
 * WAVEO — pedido de recuperação.
 */

import { useActionState } from "react";
import {
  AuthError,
  AuthField,
  AuthSuccess,
  authInputClassName,
  authSubmitClassName,
} from "@/components/auth/AuthForm";
import { requestPasswordReset, type AuthResult } from "@/lib/supabase/actions";

const INITIAL: AuthResult = { ok: false };

export function RecoveryForm() {
  const [state, action, pending] = useActionState(requestPasswordReset, INITIAL);

  return (
    <form action={action} className="flex flex-col gap-4">
      <AuthError message={!state.ok ? (state.error ?? null) : null} />
      <AuthSuccess
        message={
          state.ok
            ? "Se esse email tiver conta, vai receber o link de recuperação dentro de minutos."
            : null
        }
      />
      <AuthField id="email" label="Email">
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="voce@exemplo.pt"
          className={authInputClassName}
        />
      </AuthField>
      <button type="submit" disabled={pending} className={authSubmitClassName}>
        {pending ? "A enviar…" : "Enviar link"}
      </button>
    </form>
  );
}
