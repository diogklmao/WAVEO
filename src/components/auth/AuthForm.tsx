/**
 * WAVEO — invólucro das páginas de autenticação.
 *
 * Cartão de vidro centrado, com título, explicação curta e espaço para o
 * formulário. Mantém a linguagem Liquid Glass da aplicação; os formulários
 * concretos vivem nas páginas e recebem este invólucro.
 */

import type { ReactNode } from "react";
import { Surface } from "@/components/ui/Surface";

export function AuthCard({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6">
      <div>
        <p className="label-eyebrow">{eyebrow}</p>
        <h1 className="font-display mt-2 text-2xl font-bold tracking-tight text-white drop-shadow-[0_2px_12px_rgba(4,10,24,0.55)] sm:text-3xl">
          {title}
        </h1>
        {description ? (
          <p className="mt-3 text-sm leading-relaxed text-white/80 drop-shadow-[0_1px_8px_rgba(4,10,24,0.5)]">
            {description}
          </p>
        ) : null}
      </div>

      <Surface className="p-5 sm:p-6">{children}</Surface>
    </div>
  );
}

/** Campos do formulário com o estilo da aplicação. */
export function AuthField({
  id,
  label,
  children,
}: {
  id: string;
  label: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label
        htmlFor={id}
        className="mb-1.5 block text-[0.6875rem] font-semibold tracking-[0.1em] text-white/60 uppercase"
      >
        {label}
      </label>
      {children}
    </div>
  );
}

/** Separador "ou" entre a entrada com Google e o formulário por email. */
export function AuthDivider({ label = "ou" }: { label?: string }) {
  return (
    <div className="my-5 flex items-center gap-3" aria-hidden="true">
      <span className="h-px flex-1 bg-white/15" />
      <span className="text-[0.625rem] font-semibold tracking-[0.18em] text-white/50 uppercase">
        {label}
      </span>
      <span className="h-px flex-1 bg-white/15" />
    </div>
  );
}

export const authInputClassName =
  "w-full rounded-xl border border-white/20 bg-white/10 px-3.5 py-2.5 text-sm text-white placeholder:text-white/40 backdrop-blur-md transition-colors outline-none focus:border-cyan-300/60 focus:bg-white/15 min-h-11";

export function AuthError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p
      role="alert"
      className="rounded-xl border border-rose-300/40 bg-rose-300/10 px-3.5 py-2.5 text-sm leading-relaxed text-rose-200"
    >
      {message}
    </p>
  );
}

export function AuthSuccess({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p
      role="status"
      className="rounded-xl border border-emerald-300/40 bg-emerald-300/10 px-3.5 py-2.5 text-sm leading-relaxed text-emerald-200"
    >
      {message}
    </p>
  );
}

export const authSubmitClassName =
  "inline-flex w-full items-center justify-center gap-2 rounded-xl border border-cyan-300/50 bg-cyan-300/15 px-4 py-2.5 text-sm font-semibold text-cyan-100 transition-all hover:bg-cyan-300/25 active:scale-[0.98] disabled:cursor-wait disabled:opacity-60 min-h-11";
