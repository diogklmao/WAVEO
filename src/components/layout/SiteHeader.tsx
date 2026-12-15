"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useSession } from "@/components/auth/session-provider";
import { IconSearch, IconUser } from "@/components/icons";
import { Wordmark } from "./Wordmark";
import { SiteNavigation } from "./SiteNavigation";

export function SiteHeader() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const { userId, email, displayName, avatarUrl } = useSession();
  // Com sessão: fotografia do perfil (carregada ou vinda do Google) ou a
  // inicial do nome. Sem sessão: ícone genérico a apontar para a entrada.

  function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const slug = query
      .trim()
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    router.push(slug ? `/spots?buscar=${encodeURIComponent(slug)}` : "/spots");
  }

  return (
    <header className="site-header">
      <div className="masthead">
        <Link href="/" className="brand-link" aria-label="WAVEO — página inicial">
          <Wordmark />
        </Link>
        <SiteNavigation />
        <form action="/spots" onSubmit={onSubmit} role="search" className="mast-search">
          <label htmlFor="waveo-search" className="sr-only">
            Procurar praia
          </label>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-white/65"
          >
            <IconSearch size={16} />
          </span>
          <input
            id="waveo-search"
            name="buscar"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Procurar praia"
            className="w-full rounded-full border border-white/20 bg-transparent py-2.5 pr-2 pl-9 text-sm text-white placeholder:text-white/65"
          />
        </form>

        <Link
          href={userId ? "/conta" : "/entrar"}
          aria-label={userId ? `Conta de ${email ?? "utilizador"}` : "Entrar ou criar conta"}
          title={userId ? `Conta de ${email ?? "utilizador"}` : "Entrar ou criar conta"}
          className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-full border border-white/25 bg-transparent text-sm font-bold text-white transition-all hover:bg-white/20 active:scale-95"
        >
          {userId && avatarUrl ? (
            <Image
              src={avatarUrl}
              alt=""
              width={44}
              height={44}
              unoptimized
              className="size-11 rounded-full object-cover"
            />
          ) : userId ? (
            <span aria-hidden="true">
              {(displayName ?? email ?? "?").slice(0, 1).toUpperCase()}
            </span>
          ) : (
            <IconUser size={18} />
          )}
        </Link>
      </div>
    </header>
  );
}
