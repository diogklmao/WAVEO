"use client";

/**
 * WAVEO — entrada com Google.
 *
 * Botão e estado do pedido. A ação corre no servidor (`signInWithGoogle`),
 * que devolve o URL do fornecedor e redireciona o browser; o regresso passa
 * por `/auth/confirm`, que troca o código por uma sessão.
 *
 * O ícone é desenhado com as cores da marca: em tema escuro, um "G" a branco
 * perderia o reconhecimento imediato.
 */

import { useActionState } from "react";
import { signInWithGoogle, type AuthResult } from "@/lib/supabase/actions";
import { AuthError } from "./AuthForm";

const INITIAL: AuthResult = { ok: true };

function GoogleGlyph() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4 shrink-0">
      <path
        fill="#4285F4"
        d="M23.5 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.55-5.17 3.55-8.87Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.08 7.95-2.91l-3.88-3c-1.08.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.28v3.09A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.28a7.21 7.21 0 0 1 0-4.56V6.63H1.28a12 12 0 0 0 0 10.74l3.99-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.43-3.43C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.63l3.99 3.09C6.22 6.86 8.87 4.75 12 4.75Z"
      />
    </svg>
  );
}

export function GoogleButton({ next = "/conta" }: { next?: string }) {
  const [state, action, pending] = useActionState(signInWithGoogle, INITIAL);

  return (
    <div className="flex flex-col gap-3">
      <form action={action}>
        <input type="hidden" name="next" value={next} />
        <button
          type="submit"
          disabled={pending}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2.5 rounded-xl border border-white/25 bg-white/95 px-4 py-2.5 text-sm font-semibold text-[#1b3e52] transition-all hover:bg-white active:scale-[0.98] disabled:cursor-wait disabled:opacity-70"
        >
          <GoogleGlyph />
          {pending ? "A abrir o Google…" : "Continuar com Google"}
        </button>
      </form>
      <AuthError message={!state.ok ? (state.error ?? null) : null} />
    </div>
  );
}
