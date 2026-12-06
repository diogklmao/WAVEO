"use client";

/**
 * WAVEO — hook de favoritos.
 *
 * Dois ramos, mesma API:
 *
 *  - sem sessão → `localStorage` (comportamento original: `useSyncExternalStore`
 *    para reação simultânea entre componentes e sincronização entre separadores);
 *  - com sessão → tabela `favourites` no Supabase (estado local + Server
 *    Actions, com atualização otimista e reposição em caso de erro).
 *
 * O snapshot do servidor é sempre uma lista vazia — o servidor não tem acesso
 * nem ao `localStorage` nem à sessão do browser neste ponto. É por isso que
 * `ready` existe: até o cliente saber de onde vêm os favoritos, mostra-se um
 * estado neutro em vez de um coração que salta.
 */

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useSession } from "@/components/auth/session-provider";
import {
  addFavourite,
  readFavourites,
  removeFavourite,
  toggleFavourite,
} from "@/lib/favourites";
import {
  addServerFavourite,
  getServerFavourites,
  removeServerFavourite,
} from "@/lib/supabase/favourites-server";

const EMPTY: readonly string[] = Object.freeze([]);
const SERVER_CHANGE_KEY = "waveo:account-favourites-changed";
const listeners = new Set<() => void>();

let cached: string[] | null = null;

function emit(): void {
  for (const listener of listeners) listener();
}

function subscribe(onStoreChange: () => void): () => void {
  listeners.add(onStoreChange);

  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key.startsWith("waveo:favoritos")) {
      cached = null;
      onStoreChange();
    }
  };

  if (typeof window !== "undefined") {
    window.addEventListener("storage", onStorage);
  }

  return () => {
    listeners.delete(onStoreChange);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", onStorage);
    }
  };
}

function getSnapshot(): string[] {
  if (cached === null) cached = readFavourites();
  return cached;
}

function getServerSnapshot(): string[] {
  // Devolve sempre a MESMA referência congelada: o React exige que o snapshot
  // do servidor seja estável, caso contrário entra em ciclo de renderização.
  return EMPTY as string[];
}

function invalidate(): void {
  cached = null;
  emit();
}

/**
 * Refresca o ramo servidor a partir de qualquer ponto (ex.: após a migração
 * dos favoritos de convidado). Sem sessão ativa, não faz nada.
 */
export function notifyFavouritesChanged(): void {
  invalidate();
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("waveo:favourites-changed"));
    try {
      window.localStorage.setItem(SERVER_CHANGE_KEY, String(Math.random()));
    } catch {
      // Neste separador o evento acima já atualizou os favoritos.
    }
  }
}

export interface UseFavouritesResult {
  favourites: string[];
  isFavourite: (slug: string) => boolean;
  toggle: (slug: string) => void;
  add: (slug: string) => void;
  remove: (slug: string) => void;
  /**
   * `false` durante a renderização no servidor e na primeira passagem no
   * cliente. Só depois de estar a `true` é que o estado dos favoritos é
   * fiável.
   */
  ready: boolean;
}

// Só no browser e apenas enquanto a Server Action está em curso. O mesmo
// evento é entregue a todos os botões, incluindo nos outros separadores.
let pendingRead: { userId: string; event?: Event; result: Promise<string[]> } | null = null;

function readAccountFavourites(userId: string, event?: Event) {
  if (pendingRead?.userId === userId && pendingRead.event === event) return pendingRead.result;
  const result = getServerFavourites().finally(() => {
    if (pendingRead?.result === result) pendingRead = null;
  });
  pendingRead = { userId, event, result };
  return result;
}

export function useFavourites(): UseFavouritesResult {
  const { userId } = useSession();
  const serverMode = userId !== null;

  const local = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const [serverFavs, setServerFavs] = useState<string[] | null>(null);

  const latestRead = useRef<Promise<string[]> | null>(null);
  const refresh = useCallback((event?: Event) => {
    if (!userId) return;
    const request = readAccountFavourites(userId, event);
    latestRead.current = request;
    request
      .catch(() => [])
      .then((list) => { if (request === latestRead.current) setServerFavs(list); });
  }, [userId]);

  useEffect(() => {
    if (!userId) {
      setServerFavs(null);
      return;
    }
    refresh();
    const onChange = (event: Event) => refresh(event);
    window.addEventListener("waveo:favourites-changed", onChange);
    const onStorage = (event: StorageEvent) => {
      if (event.key === SERVER_CHANGE_KEY) refresh(event);
    };
    window.addEventListener("storage", onStorage);
    return () => {
      latestRead.current = null;
      window.removeEventListener("waveo:favourites-changed", onChange);
      window.removeEventListener("storage", onStorage);
    };
  }, [userId, refresh]);

  const favourites = useMemo(
    () => (serverMode ? (serverFavs ?? []) : local),
    [serverMode, serverFavs, local],
  );
  const ready = serverMode ? serverFavs !== null : favourites !== EMPTY;

  const isFavourite = useCallback(
    (slug: string) => favourites.includes(slug),
    [favourites],
  );

  const toggle = useCallback(
    (slug: string) => {
      if (!userId) {
        toggleFavourite(slug);
        invalidate();
        return;
      }
      const adding = !favourites.includes(slug);
      setServerFavs((prev) =>
        adding ? [...(prev ?? []), slug] : (prev ?? []).filter((s) => s !== slug),
      );
      (adding ? addServerFavourite(slug) : removeServerFavourite(slug))
        .then(notifyFavouritesChanged)
        .catch(() => refresh());
    },
    [userId, favourites, refresh],
  );

  const add = useCallback(
    (slug: string) => {
      if (!userId) {
        addFavourite(slug);
        invalidate();
        return;
      }
      if (favourites.includes(slug)) return;
      setServerFavs((prev) => [...(prev ?? []), slug]);
      addServerFavourite(slug).then(notifyFavouritesChanged).catch(() => refresh());
    },
    [userId, favourites, refresh],
  );

  const remove = useCallback(
    (slug: string) => {
      if (!userId) {
        removeFavourite(slug);
        invalidate();
        return;
      }
      setServerFavs((prev) => (prev ?? []).filter((s) => s !== slug));
      removeServerFavourite(slug).then(notifyFavouritesChanged).catch(() => refresh());
    },
    [userId, refresh],
  );

  return {
    favourites,
    isFavourite,
    toggle,
    add,
    remove,
    ready,
  };
}
