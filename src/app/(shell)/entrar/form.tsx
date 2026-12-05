"use client";

/**
 * WAVEO — formulário de entrada.
 *
 * Client Component fino: o estado do pedido vive em `useActionState` e a
 * validação a sério vive na Server Action. Após sucesso, navega para `next`
 * (a sessão já vem nos cookies da resposta da ação).
 */

import { useActionState } from "react";
import {
  AuthError,
  AuthField,
  authInputClassName,
  authSubmitClassName,
} from "@/components/auth/AuthForm";
import { signIn, type AuthResult } from "@/lib/supabase/actions";

const INITIAL: AuthResult = { ok: false };

export function LoginForm({ linkError, next }: { linkError: string | null; next: string }) {
  const [state, action, pending] = useActionState(signIn, INITIAL);

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="next" value={next} />
      <AuthError message={state.error ?? linkError} />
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
          autoComplete="current-password"
          placeholder="••••••••"
          className={authInputClassName}
        />
      </AuthField>
      <button type="submit" disabled={pending} className={authSubmitClassName}>
        {pending ? "A entrar…" : "Entrar"}
      </button>
    </form>
  );
}
