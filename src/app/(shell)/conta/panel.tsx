"use client";

/**
 * WAVEO — painel da conta.
 *
 * Edição de perfil (nome + praia predefinida) e saída de sessão. O email
 * não se altera aqui de propósito: mudança de email exige nova verificação
 * e ficará para uma segunda vaga.
 */

import { useActionState } from "react";
import { AvatarUploader } from "@/components/auth/AvatarUploader";
import { AuthError, AuthField, AuthSuccess, authInputClassName, authSubmitClassName } from "@/components/auth/AuthForm";
import { Surface } from "@/components/ui/Surface";
import { signOut, updateProfile, type AuthResult } from "@/lib/supabase/actions";
import { SPOTS } from "@/lib/spots";

const INITIAL: AuthResult = { ok: false };

export function AccountPanel({
  email,
  displayName,
  avatarUrl,
  defaultSpot,
  favouritesCount,
}: {
  email: string;
  displayName: string;
  avatarUrl: string | null;
  defaultSpot: string;
  favouritesCount: number;
}) {
  const [state, action, pending] = useActionState(updateProfile, INITIAL);

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Surface className="p-5 sm:p-6">
        <h2 className="font-display text-lg font-semibold tracking-tight text-white">Perfil</h2>
        <div className="mt-4 border-b border-white/12 pb-5">
          <AvatarUploader
            avatarUrl={avatarUrl}
            initial={(displayName || email || "?").slice(0, 1).toUpperCase()}
          />
        </div>
        <form action={action} className="mt-5 flex flex-col gap-4">
          <AuthError message={!state.ok ? (state.error ?? null) : null} />
          <AuthSuccess message={state.ok ? "Perfil guardado." : null} />
          <AuthField id="email-ro" label="Email">
            <input
              id="email-ro"
              type="email"
              value={email}
              disabled
              aria-disabled="true"
              className={`${authInputClassName} cursor-not-allowed opacity-60`}
            />
          </AuthField>
          <AuthField id="displayName" label="Nome">
            <input
              id="displayName"
              name="displayName"
              type="text"
              maxLength={60}
              defaultValue={displayName}
              autoComplete="nickname"
              placeholder="Como devemos tratá-lo?"
              className={authInputClassName}
            />
          </AuthField>
          <AuthField id="defaultSpot" label="Praia predefinida">
            <select
              id="defaultSpot"
              name="defaultSpot"
              defaultValue={defaultSpot}
              className={`${authInputClassName} appearance-none`}
            >
              <option value="">Sem praia predefinida</option>
              {SPOTS.map((spot) => (
                <option key={spot.id} value={spot.slug}>
                  {spot.name}
                </option>
              ))}
            </select>
          </AuthField>
          <button type="submit" disabled={pending} className={authSubmitClassName}>
            {pending ? "A guardar…" : "Guardar perfil"}
          </button>
        </form>
      </Surface>

      <div className="flex flex-col gap-5">
        <Surface className="p-5 sm:p-6">
          <h2 className="font-display text-lg font-semibold tracking-tight text-white">
            Favoritos sincronizados
          </h2>
          <p className="metric-hero mt-2 text-4xl">
            {favouritesCount}{" "}
            <span className="text-base font-medium text-white/60">
              {favouritesCount === 1 ? "praia guardada" : "praias guardadas"}
            </span>
          </p>
          <p className="mt-2 text-sm leading-relaxed text-white/70">
            Disponíveis em qualquer dispositivo onde entre com esta conta.
          </p>
        </Surface>

        <Surface className="p-5 sm:p-6">
          <h2 className="font-display text-lg font-semibold tracking-tight text-white">Sessão</h2>
          <p className="mt-2 text-sm leading-relaxed text-white/70">
            Sair termina a sessão neste browser. Os favoritos guardados no
            servidor ficam intactos e voltam quando entrar de novo.
          </p>
          <form action={signOut} className="mt-4">
            <button
              type="submit"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-medium text-white/85 transition-all hover:border-rose-300/50 hover:text-white active:scale-[0.98]"
            >
              Terminar sessão
            </button>
          </form>
        </Surface>
      </div>
    </div>
  );
}
