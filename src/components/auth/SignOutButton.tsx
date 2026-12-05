"use client";

/**
 * WAVEO — botão de saída (reexportado a partir do painel da conta).
 *
 * Existe como módulo próprio para que o cabeçalho também possa terminar
 * sessão sem duplicar lógica. A ação corre no servidor; este botão apenas
 * a invoca a partir de um formulário.
 */

import { signOut } from "@/lib/supabase/actions";

export function SignOutButton({ className }: { className?: string }) {
  return (
    <form action={signOut}>
      <button
        type="submit"
        className={
          className ??
          "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-medium text-white/85 transition-all hover:text-white active:scale-[0.98]"
        }
      >
        Terminar sessão
      </button>
    </form>
  );
}
