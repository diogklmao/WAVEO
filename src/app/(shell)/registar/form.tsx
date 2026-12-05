"use client";

/**
 * WAVEO — formulário de registo.
 */

import { useActionState } from "react";
import {
  AuthError,
  AuthField,
  AuthSuccess,
  authInputClassName,
  authSubmitClassName,
} from "@/components/auth/AuthForm";
import { signUp, type AuthResult } from "@/lib/supabase/actions";

const INITIAL: AuthResult = { ok: false };

export function RegisterForm() {
  const [state, action, pending] = useActionState(signUp, INITIAL);

  return (
    <form action={action} className="flex flex-col gap-4">
      <AuthError message={!state.ok ? (state.error ?? null) : null} />
      <AuthSuccess
        message={
          state.ok
            ? "Conta criada. Verifique o email para confirmar — depois os favoritos deste browser passam para a conta."
            : null
        }
      />
      <AuthField id="displayName" label="Nome (opcional)">
        <input
          id="displayName"
          name="displayName"
          type="text"
          maxLength={60}
          autoComplete="nickname"
          placeholder="Como devemos tratá-lo?"
          className={authInputClassName}
        />
      </AuthField>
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
      <AuthField id="password" label="Palavra-passe">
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
      <button type="submit" disabled={pending} className={authSubmitClassName}>
        {pending ? "A criar…" : "Criar conta"}
      </button>
    </form>
  );
}
