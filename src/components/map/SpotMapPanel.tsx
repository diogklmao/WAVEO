"use client";

/**
 * WAVEO — painel do mapa.
 *
 * Envolve o mapa num componente carregado apenas no cliente e mantém a lista de
 * spots ao lado. A lista não é decorativa: é a alternativa acessível ao mapa e
 * o que garante que a aplicação continua a servir para alguma coisa se o WebGL
 * não estiver disponível ou se o utilizador navegar só com o teclado.
 */

import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo, useState } from "react";
import { IconArrowRight, IconMapPin } from "@/components/icons";
import { ScoreBadge } from "@/components/ui/Surface";
import { sortByScore } from "@/components/spots/SpotList";
import { formatDirectionShort, formatKmh, formatMeters, formatSeconds, formatScore } from "@/lib/format";
import type { SpotSummary } from "@/lib/types";
import type { SpotMapPoint } from "./SpotMap";

const SpotMap = dynamic(() => import("./SpotMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center rounded-[var(--radius-card)] border border-white/15 bg-[#0b1830]">
      <div className="flex flex-col items-center gap-3">
        <span className="skeleton size-11 rounded-full" />          <p className="text-xs tracking-wide text-white/50 uppercase">A carregar o mapa…</p>
      </div>
    </div>
  ),
});

export function SpotMapPanel({ summaries }: { summaries: SpotSummary[] }) {
  const ordered = useMemo(() => sortByScore(summaries), [summaries]);
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);

  const points = useMemo<SpotMapPoint[]>(
    () =>
      summaries.map(({ spot, score }) => ({
        slug: spot.slug,
        name: spot.name,
        lat: spot.lat,
        lon: spot.lon,
        score: score.value,
        band: score.band,
      })),
    [summaries],
  );

  const selected = summaries.find((summary) => summary.spot.slug === selectedSlug) ?? null;

  return (
    <div className="atlas-map">
      <div className="atlas-map-scene">
        <SpotMap
          points={points}
          selectedSlug={selectedSlug}
          onSelect={setSelectedSlug}
          className="atlas-map-frame"
        />
      </div>
      <section className="atlas-map-index" aria-labelledby="praias-no-mapa">
        <h2 id="praias-no-mapa">Praias por pontuação</h2>
          <ul className="min-h-0 flex-1 divide-y divide-white/10 overflow-y-auto">
            {ordered.map((summary) => {
              const active = summary.spot.slug === selectedSlug;
              const { spot, current, score } = summary;
              return (
                <li key={spot.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedSlug(spot.slug)}
                    aria-pressed={active}
                    className="atlas-map-option"
                  >
                    <span aria-hidden="true" className="atlas-map-pin">
                      <IconMapPin size={16} />
                    </span>

                    <span className="min-w-0 flex-1">
                      <span
                        className="block truncate text-sm font-semibold text-white"
                        title={spot.name}
                      >
                        {spot.name}
                      </span>
                      <span className="mt-0.5 block truncate text-xs text-white/55">
                        {formatMeters(current?.waveHeight)} ·{" "}
                        {formatSeconds(current?.swellPeriod ?? current?.wavePeriod)} ·{" "}
                        {formatKmh(current?.windSpeed)}
                        {current?.windDirection !== null && current?.windDirection !== undefined
                          ? ` ${formatDirectionShort(current.windDirection)}`
                          : ""}
                      </span>
                    </span>

                    <ScoreBadge score={score.value} band={score.band} showValue={false} />
                    <span className="w-9 shrink-0 text-right font-mono text-sm font-semibold text-white tabular-nums">
                      {score.band === "indisponivel" ? "—" : formatScore(score.value)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
      </section>
      <div className="atlas-map-selection" aria-live="polite">
        {selected ? (
          <div className="atlas-map-detail glass glass-panel">
            <p className="label-eyebrow">Praia selecionada</p>
            <h3 className="font-display mt-1.5 text-base font-semibold text-white">
              {selected.spot.name}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-white/70">
              {selected.spot.characteristics.summary}
            </p>
            <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
              <div>
                <dt className="text-white/55">Ondulação</dt>
                <dd className="font-mono font-semibold text-white">
                  {formatMeters(selected.current?.waveHeight)}
                </dd>
              </div>
              <div>
                <dt className="text-white/55">Vento</dt>
                <dd className="font-mono font-semibold text-white">
                  {formatKmh(selected.current?.windSpeed)}
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="text-white/55">Melhor janela</dt>
                <dd className="font-semibold text-white">
                  {selected.bestWindow ? selected.bestWindow.headline : "Sem janela recomendada"}
                </dd>
              </div>
            </dl>
            <Link
              href={`/spots/${selected.spot.slug}`}
              className="atlas-button mt-3"
            >
              Abrir previsão completa
              <IconArrowRight size={15} />
            </Link>
          </div>
        ) : (
          <p className="atlas-map-prompt">A melhor janela aparece ao selecionar a praia.</p>
        )}
      </div>
    </div>
  );
}
