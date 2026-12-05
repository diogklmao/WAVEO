/**
 * WAVEO — faixa de métricas essenciais.
 *
 * A leitura de relance: pontuação, altura, período, vento e swell numa linha
 * de pílulas foscas, antes de qualquer explicação. É a mesma informação das
 * secções abaixo, condensada para quem só quer saber "como está".
 */

import type { ReactNode } from "react";
import {
  IconGauge,
  IconLayers,
  IconStar,
  IconWave,
  IconWind,
} from "@/components/icons";
import {
  formatDirectionShort,
  formatKmh,
  formatMeters,
  formatScore,
  formatSeconds,
  scoreBandLabel,
} from "@/lib/format";
import type { HourlyForecast, SurfScore } from "@/lib/types";

function Pill({
  icon,
  label,
  value,
  sub,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  sub?: string;
}) {
  return (
    <div className="flex shrink-0 snap-start items-center gap-2.5 rounded-2xl border border-white/25 bg-[rgba(10,22,44,0.35)] py-2 pr-4 pl-3 shadow-[0_8px_24px_-12px_rgba(4,8,20,0.6)] backdrop-blur-xl">
      <span className="grid size-8 shrink-0 place-items-center rounded-xl border border-cyan-300/30 bg-cyan-300/15 text-cyan-100">
        {icon}
      </span>
      <span className="min-w-0">
        <span className="block text-[0.5625rem] font-bold tracking-[0.12em] text-white/60 uppercase">
          {label}
        </span>
        <span className="mt-0.5 flex items-baseline gap-1.5">
          <span className="font-mono text-[0.9375rem] leading-none font-bold text-white tabular-nums">
            {value}
          </span>
          {sub ? (
            <span className="truncate text-[0.625rem] font-semibold tracking-wide text-cyan-100/90 uppercase">
              {sub}
            </span>
          ) : null}
        </span>
      </span>
    </div>
  );
}

export function MetricPills({
  score,
  current,
}: {
  score: SurfScore;
  current: HourlyForecast | null;
}) {
  const unavailable = score.band === "indisponivel";
  const period = current?.swellPeriod ?? current?.wavePeriod ?? null;
  const swell = current?.swellHeight ?? current?.waveHeight ?? null;

  return (
    <div
      className="no-scrollbar -mx-1 flex snap-x gap-2 overflow-x-auto px-1 py-1"
      role="group"
      aria-label="Condições essenciais neste momento"
    >
      <Pill
        icon={<IconStar size={15} filled />}
        label="Surf score"
        value={unavailable ? "—" : formatScore(score.value)}
        sub={unavailable ? "sem dados" : scoreBandLabel(score.band)}
      />
      <Pill
        icon={<IconWave size={15} />}
        label="Altura"
        value={
          current?.waveHeight === null || current?.waveHeight === undefined
            ? "—"
            : formatMeters(current.waveHeight).replace(" m", "")
        }
        sub="m"
      />
      <Pill
        icon={<IconGauge size={15} />}
        label="Período"
        value={period === null ? "—" : formatSeconds(period).replace(" s", "")}
        sub={period === null ? undefined : "s"}
      />
      <Pill
        icon={<IconWind size={15} />}
        label="Vento"
        value={
          current?.windSpeed === null || current?.windSpeed === undefined
            ? "—"
            : formatKmh(current.windSpeed).replace(" km/h", "")
        }
        sub={
          current?.windSpeed === null || current?.windSpeed === undefined
            ? "km/h"
            : `km/h ${current.windDirection !== null && current.windDirection !== undefined ? formatDirectionShort(current.windDirection) : ""}`.trim()
        }
      />
      <Pill
        icon={<IconLayers size={15} />}
        label="Ondulação"
        value={
          swell === null || swell === undefined
            ? "—"
            : formatMeters(swell).replace(" m", "")
        }
        sub="m swell"
      />
    </div>
  );
}
