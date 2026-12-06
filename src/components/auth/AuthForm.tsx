/**
 * WAVEO — invólucro das páginas de autenticação.
 *
 * Cabeçalho e formulário num painel de leitura, com uma fotografia de Espinho.
 */

import type { ReactNode } from "react";
import { AtlasPhoto } from "@/components/spots/AtlasPhoto";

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
    <div className="account-spread">
      <section className="account-sheet">
        <header>
          <p className="chapter-label">{eyebrow}</p>
          <h1>{title}</h1>
          {description && <p className="account-lead">{description}</p>}
        </header>
        <div className="account-form">{children}</div>
      </section>
      <AtlasPhoto slug="espinho" name="Espinho" />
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
        className="account-label"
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

export const authInputClassName = "account-input";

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

export const authSubmitClassName = "account-submit";
