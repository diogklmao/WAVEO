"use client";

/**
 * WAVEO — painel de favoritos.
 *
 * A lista vive no cliente (no `localStorage` para convidados, na conta para
 * quem tem sessão), logo a filtragem tem de acontecer aqui. O servidor entrega
 * todas as previsões já calculadas e este componente limita-se a escolher
 * quais mostrar — não faz pedidos próprios, pelo que mudar de separador ou
 * marcar um favorito é instantâneo.
 */

import Link from "next/link";
import { useMemo } from "react";
import { IconBookmark, IconArrowRight } from "@/components/icons";
import { SpotList, SpotListSkeleton } from "@/components/spots/SpotList";
import { sortByScore } from "@/lib/spots";
import { AtlasPhoto } from "./AtlasPhoto";
import { useSession } from "@/components/auth/session-provider";
import { useFavourites } from "@/hooks/useFavourites";
import type { SpotSummary } from "@/lib/types";

export function FavouritesBoard({
  summaries,
  nowEpochMs,
}: {
  summaries: SpotSummary[];
  nowEpochMs: number;
}) {
  const { favourites, ready } = useFavourites();
  const { userId } = useSession();

  const ordered = useMemo(() => {
    const bySlug = new Map(summaries.map((summary) => [summary.spot.slug, summary]));
    const selected = favourites
      .map((slug) => bySlug.get(slug))
      .filter((summary): summary is SpotSummary => summary !== undefined);
    return sortByScore(selected);
  }, [favourites, summaries]);

  // Antes de o `localStorage` ser lido não sabemos se há favoritos. Mostrar um
  // estado vazio aqui seria mentir; mostramos um esqueleto.
  if (!ready) {
    return <SpotListSkeleton count={2} />;
  }

  if (ordered.length === 0) {
    return (
      <section className="atlas-empty-book">
        <div>
          <IconBookmark size={24} />
          <h2>Ainda não guardou nenhuma praia</h2>
          <p>{userId
            ? "Use o marcador junto ao nome da praia para a guardar na sua conta e comparar as previsões em qualquer dispositivo."
            : "Use o marcador junto ao nome da praia para a guardar neste browser. Com uma conta pode sincronizar os favoritos entre dispositivos."}</p>
          <Link className="atlas-button" href="/spots">Explorar praias <IconArrowRight size={16} /></Link>
        </div>
        <AtlasPhoto slug="costa-da-caparica" name="Costa da Caparica" />
      </section>
    );
  }

  return (
    <>
      <p className="text-xs leading-relaxed text-white/55">
        {ordered.length === 1 ? "1 spot guardado" : `${ordered.length} spots guardados`}{" "}
        {userId
          ? "na sua conta — disponíveis em qualquer dispositivo onde entre."
          : "neste dispositivo. Os favoritos são locais a este browser; entre na conta para os sincronizar."}
      </p>
      <SpotList summaries={ordered} nowEpochMs={nowEpochMs} />
      <p className="atlas-footnote"><Link href="/sobre#fotografias">Créditos das fotografias</Link></p>
    </>
  );
}
