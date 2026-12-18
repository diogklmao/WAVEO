/**
 * WAVEO — faixa horária.
 *
 * A leitura que um surfista faz antes de sair de casa é sequencial: "a partir
 * de que hora é que isto compõe?". A faixa responde a isso numa linha, com
 * scroll horizontal no telemóvel, sem obrigar a interpretar um gráfico.
 *
 * É um Server Component: não tem estado nem interatividade, apenas scroll
 * nativo do browser.
 */

import { DirectionArrow } from "@/components/ui/CompassDial";
import { scoreColor, formatDecimal, formatDirectionShort, formatInteger, scoreBandLabel } from "@/lib/format";
import { currentPortugalHourStart, formatPortugalTimeShort, portugalDayKey, relativeDayLabel } from "@/lib/time";
import type { ScoredHour } from "@/lib/surf/evaluate";

export function HourlyStrip({
  scored,
  nowEpochMs,
  maxHours = 24,
  label = "Próximas 24 horas",
}: {
  scored: ScoredHour[];
  nowEpochMs: number;
  maxHours?: number;
  label?: string;
}) {
  const start = currentPortugalHourStart(nowEpochMs);
  const end = start + maxHours * 3_600_000;
  const entries = scored.filter(({ hour }) => hour.epochMs >= start && hour.epochMs < end);

  if (entries.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-white/20 bg-white/5 px-4 py-6 text-center text-sm text-white/65">
        Não há horas de previsão futuras para apresentar.
      </p>
    );
  }

  const heights = entries
    .map((entry) => entry.hour.waveHeight)
    .filter((value): value is number => value !== null && Number.isFinite(value));
  const maxHeight = heights.length > 0 ? Math.max(...heights) : 1;

  return (
    <div
      className="hour-strip relative -mx-1 flex snap-x gap-1 overflow-x-auto px-1 pb-2"
      tabIndex={0}
      role="group"
      aria-label={`${label}: ${entries.length} horas de previsão`}
    >
      {entries.map((entry, index) => {
        const previous = index > 0 ? (entries[index - 1] ?? null) : null;
        const startsNewDay =
          previous === null ||
          portugalDayKey(previous.hour.epochMs) !== portugalDayKey(entry.hour.epochMs);
        const isNow = entry.hour.epochMs <= nowEpochMs && index === 0;
        const waveHeight = entry.hour.waveHeight;
        const barFraction =
          waveHeight !== null && waveHeight > 0 && maxHeight > 0
            ? Math.max(0.06, Math.min(1, waveHeight / maxHeight))
            : 0;
        const colour = entry.score.band === "indisponivel" ? "#64748b" : scoreColor(entry.score.value);

        return (
          <div key={entry.hour.epochMs} className="flex shrink-0 snap-start flex-col">
            <div className="h-4 text-center text-[0.625rem] font-semibold tracking-wide text-cyan-200 uppercase">
              {startsNewDay ? relativeDayLabel(entry.hour.epochMs, nowEpochMs) : null}
            </div>

            <div
              data-ocean="subtle"
              data-light={entry.hour.isDay === null ? undefined : entry.hour.isDay ? "day" : "night"}
              aria-current={isNow ? "time" : undefined}
              className={`hour-tile flex w-[4.75rem] flex-col items-center gap-1.5 rounded-lg border px-1.5 py-2 ${
                isNow
                  ? "border-cyan-300/50 bg-cyan-300/12"
                  : "border-white/12 bg-white/6"
              }`}
            >
              <div className="hour-time flex items-center gap-1">
                <span className="font-mono text-[0.6875rem] font-semibold text-white/85 tabular-nums">
                  {formatPortugalTimeShort(entry.hour.epochMs)}
                  {entry.hour.isDay !== null && <span className="sr-only">{entry.hour.isDay ? ", dia" : ", noite"}</span>}
                </span>
                {isNow ? (
                  <span className="rounded-full bg-cyan-300/20 px-1 text-[0.5625rem] font-bold tracking-wide text-cyan-100 uppercase">
                    agora
                  </span>
                ) : null}
              </div>

              {/* Barra de altura de onda, proporcional ao máximo da janela */}
              <div
                className="hour-wave flex h-11 w-full items-end justify-center"
                aria-hidden="true"
              >
                <div
                  className="w-6 rounded-t-md"
                  style={{
                    height: `${Math.round(barFraction * 100)}%`,
                    background: `linear-gradient(180deg, ${colour} 0%, color-mix(in srgb, ${colour} 33%, transparent) 100%)`,
                  }}
                />
              </div>

              <span className="font-mono text-sm font-semibold text-white tabular-nums">
                {waveHeight === null ? "—" : `${formatDecimal(waveHeight)}`}
                <span className="text-[0.625rem] font-normal text-white/55"> m</span>
              </span>

              <div className="flex flex-col items-center text-white/80">
                <span className="flex items-center gap-0.5 text-[0.6875rem]">
                  <span className="sr-only">Direção do vento: </span>
                  <DirectionArrow
                    direction={entry.hour.windDirection}
                    size={13}
                    className="text-lime-300"
                  />
                  {entry.hour.windDirection !== null && formatDirectionShort(entry.hour.windDirection)}
                </span>
                <span className="font-mono text-[0.6875rem] tabular-nums">
                  {entry.hour.windSpeed === null ? "—" : formatInteger(entry.hour.windSpeed)} km/h
                </span>
              </div>

              <span
                className="mt-0.5 w-full rounded-md border py-0.5 text-center font-mono text-xs font-bold text-white tabular-nums"
                style={{
                  borderColor: `color-mix(in srgb, ${colour} var(--score-rim, 53%), transparent)`,
                  backgroundColor: `color-mix(in srgb, ${colour} 15%, transparent)`,
                }}
                title={scoreBandLabel(entry.score.band)}
              >
                <span className="sr-only">Pontuação de surf, {scoreBandLabel(entry.score.band)}. </span>{entry.score.band === "indisponivel" ? "—" : formatDecimal(entry.score.value)}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
