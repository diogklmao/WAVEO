"use client";

/**
 * WAVEO — migração dos favoritos de convidado.
 *
 * Corre uma vez por sessão autenticada: lê o `localStorage`, une-o aos
 * favoritos do servidor e SÓ DEPOIS limpa o lado local. Se a sincronização
 * falhar, nada é apagado e o aviso fica visível com botão de repetição —
 * perder favoritos silenciosamente nunca é uma opção.
 *
 * É invisível quando não há nada para migrar.
 */

import { useCallback, useEffect, useState } from "react";
import { IconAlert, IconCheck } from "@/components/icons";
import { removeMigratedFavourites, readFavourites } from "@/lib/favourites";
import { useRouter } from "next/navigation";
import { notifyFavouritesChanged } from "@/hooks/useFavourites";
import { syncGuestFavourites } from "@/lib/supabase/favourites-server";
import { useSession } from "./session-provider";

type Status = "idle" | "syncing" | "done" | "error";

export function FavouritesSyncRunner() {
  const { userId } = useSession();
  const router = useRouter();
  const [status, setStatus] = useState<Status>("idle");
  const [migrated, setMigrated] = useState(0);

  const run = useCallback(async () => {
    if (!userId) return;
    const local = readFavourites();
    if (local.length === 0) return;

    setStatus("syncing");
    try {
      const result = await syncGuestFavourites(local);
      // Só limpa o local DEPOIS da confirmação do servidor.
      removeMigratedFavourites(local);
      setMigrated(result.inserted);
      setStatus("done");
      notifyFavouritesChanged();
      router.refresh();
    } catch {
      setStatus("error");
    }
  }, [userId, router]);

  useEffect(() => {
    void run();
  }, [run]);

  if (!userId || status === "idle" || status === "syncing") return null;

  if (status === "done" && migrated > 0) {
    return (
      <p
        role="status"
        className="surface flex items-center gap-3 px-4 py-3 text-sm text-white/85"
      >
        <span className="shrink-0 text-emerald-300">
          <IconCheck size={16} />
        </span>
        {migrated === 1
          ? "1 favorito deste browser passou para a conta."
          : `${migrated} favoritos deste browser passaram para a conta.`}
      </p>
    );
  }

  if (status === "error") {
    return (
      <div
        role="alert"
        className="surface flex flex-wrap items-center justify-between gap-3 px-4 py-3"
      >
        <p className="flex min-w-0 items-center gap-2.5 text-sm text-white/85">
          <span className="shrink-0 text-amber-300">
            <IconAlert size={16} />
          </span>
          Não foi possível sincronizar os favoritos deste browser. Nada foi
          apagado — pode tentar de novo.
        </p>
        <button
          type="button"
          onClick={() => {
            setStatus("idle");
            void run();
          }}
          className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl border border-cyan-300/50 bg-cyan-300/15 px-4 py-2 text-sm font-semibold text-cyan-100 transition-all hover:bg-cyan-300/25 active:scale-[0.98]"
        >
          Tentar de novo
        </button>
      </div>
    );
  }

  return null;
}
