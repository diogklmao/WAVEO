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
import { ScoreBadge, cx } from "@/components/ui/Surface";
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
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <SpotMap
        points={points}
        selectedSlug={selectedSlug}
        onSelect={setSelectedSlug}
        className="h-[24rem] sm:h-[30rem] lg:h-[38rem]"
      />

      <div className="flex min-h-0 flex-col gap-4">
        <div className="surface flex min-h-0 flex-1 flex-col overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-white/12 px-4 py-3">
            <h2 className="font-display text-sm font-semibold tracking-wide text-white">
              Spots por pontuação
            </h2>
            <span className="text-[0.625rem] tracking-wide text-white/50 uppercase">
              agora
            </span>
          </div>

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
                    className={cx(
                      "flex w-full items-center gap-3 px-4 py-3 text-left transition-colors",
                      active ? "bg-cyan-300/12" : "hover:bg-white/8",
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cx(
                        "mt-0.5 shrink-0 transition-colors",
                        active ? "text-cyan-200" : "text-white/40",
                      )}
                    >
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
        </div>

        {selected ? (
          <div className="surface surface-accent animate-rise p-4">
            <p className="label-eyebrow">Spot selecionado</p>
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
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-cyan-300/50 bg-cyan-300/15 px-4 py-2.5 text-sm font-semibold text-cyan-100 transition-colors hover:bg-cyan-300/25"
            >
              Abrir previsão completa
              <IconArrowRight size={15} />
            </Link>
          </div>
        ) : (
          <div className="surface p-4">
            <p className="text-sm leading-relaxed text-white/65">
              Selecione um marcador no mapa ou um spot na lista para ver o
              resumo e abrir a previsão completa.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
