"use client";

/**
 * WAVEO — sessão para Client Components.
 *
 * O layout (Server Component) lê o utilizador uma vez e entrega-o aqui.
 * Componentes cliente (cabeçalho, hook de favoritos) consomem este contexto
 * em vez de cada um pedir a sessão — um pedido por renderização, não dez.
 */

import { createContext, useContext, type ReactNode } from "react";

export interface SessionInfo {
  userId: string | null;
  email: string | null;
  displayName: string | null;
  avatarUrl: string | null;
}

const SessionContext = createContext<SessionInfo>({
  userId: null,
  email: null,
  displayName: null,
  avatarUrl: null,
});

export function SessionProvider({
  userId,
  email,
  displayName,
  avatarUrl,
  children,
}: SessionInfo & { children: ReactNode }) {
  return (
    <SessionContext.Provider value={{ userId, email, displayName, avatarUrl }}>
      {children}
    </SessionContext.Provider>
  );
}

export function useSession(): SessionInfo {
  return useContext(SessionContext);
}
