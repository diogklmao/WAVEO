/**
 * WAVEO — previsão multi-dia.
 *
 * Uma tabela, porque é uma comparação entre dias ao longo das mesmas
 * grandezas. A ordenação das colunas segue a ordem por que um surfista decide:
 * primeiro o mar, depois o vento, depois o conforto, e só no fim a pontuação
 * que resume tudo.
 */

import type { ReactNode } from "react";
import { cx } from "@/components/ui/Surface";
import {
  formatDirectionShort,
  formatInteger,
  formatMeterRange,
  formatScore,
  scoreBandLabel,
  scoreColor,
} from "@/lib/format";
import { peakHourLabel } from "@/lib/surf/daily";
import type { DailySummary } from "@/lib/types";

export function DailyForecast({
  daily,
  className,
}: {
  daily: DailySummary[];
  className?: string;
}) {
  if (daily.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-white/20 bg-white/5 px-4 py-6 text-center text-sm text-white/65">
        Não há dias de previsão disponíveis.
      </p>
    );
  }

  return (
    <div role="region" aria-label="Previsão diária por dia" tabIndex={0} className={cx("daily-scroll relative -mx-1 overflow-x-auto px-1", className)}>
      <table className="w-full min-w-[52rem] border-collapse text-sm">
        <caption className="sr-only">
          Resumo diário da previsão: altura de onda, período, vento,
          temperaturas, pontuação e melhor hora de cada dia.
        </caption>
        <thead>
          <tr className="border-b border-white/15 text-left">
            <Th className="w-[8.5rem]">Dia</Th>
            <Th>Ondulação</Th>
            <Th>Período</Th>
            <Th>Vento</Th>
            <Th>Ar</Th>
            <Th>Água</Th>
            <Th className="w-[9rem]">Pontuação</Th>
            <Th>Melhor hora</Th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/10">
          {daily.map((day) => {
            const unavailable = day.band === "indisponivel";
            const colour = unavailable ? "#64748b" : scoreColor(day.scoreAvg ?? 0);

            return (
              <tr key={day.date} className="align-middle transition-colors hover:bg-white/5">
                <td className="py-3 pr-4">
                  <span className="block font-semibold text-white">{day.label}</span>
                  <span className="mt-0.5 block text-[0.625rem] tracking-wide text-white/55 uppercase">
                    {day.weekday}
                  </span>
                </td>

                <td className="py-3 pr-4">
                  <span className="font-mono font-semibold text-white tabular-nums">
                    {formatMeterRange(day.waveHeightMin, day.waveHeightMax)}
                  </span>
                </td>

                <td className="py-3 pr-4">
                  <span className="font-mono text-white/85 tabular-nums">
                    {day.wavePeriodAvg === null ? "—" : `${formatInteger(day.wavePeriodAvg)} s`}
                  </span>
                </td>

                <td className="py-3 pr-4">
                  <span className="inline-flex items-baseline gap-1.5">
                    <span className="font-mono text-white tabular-nums">
                      {day.windSpeedAvg === null ? "—" : `${formatInteger(day.windSpeedAvg)}`}
                    </span>
                    <span className="text-[0.6875rem] text-white/55">km/h</span>
                    {day.windDirectionDominant !== null ? (
                      <span className="text-[0.6875rem] font-semibold text-white/70">
                        {formatDirectionShort(day.windDirectionDominant)}
                      </span>
                    ) : null}
                  </span>
                  {day.windGustMax !== null ? (
                    <span className="mt-0.5 block text-[0.6875rem] text-white/55">
                      rajadas até {formatInteger(day.windGustMax)} km/h
                    </span>
                  ) : null}
                </td>

                <td className="py-3 pr-4">
                  <span className="font-mono text-white/85 tabular-nums">
                    {day.airTempMin === null || day.airTempMax === null
                      ? "—"
                      : `${Math.round(day.airTempMin)}° / ${Math.round(day.airTempMax)}°`}
                  </span>
                </td>

                <td className="py-3 pr-4">
                  <span className="font-mono text-white/85 tabular-nums">
                    {day.waterTempAvg === null
                      ? "—"
                      : `${Math.round(day.waterTempAvg)}°`}
                  </span>
                </td>

                <td className="py-3 pr-4">
                  <div className="flex items-center gap-2">
                    <span className="w-10 shrink-0 font-mono text-base font-bold text-white tabular-nums">
                      {unavailable ? "—" : formatScore(day.scoreAvg)}
                    </span>
                    <span className="h-1.5 w-14 shrink-0 overflow-hidden rounded-full bg-white/10">
                      <span
                        className="block h-full rounded-full"
                        style={{
                          width: `${unavailable ? 0 : Math.round(((day.scoreAvg ?? 0) / 10) * 100)}%`,
                          background: colour,
                        }}
                      />
                    </span>
                  </div>
                  <span className="mt-0.5 block text-[0.625rem] text-white/55">
                    {unavailable
                      ? "sem dados"
                      : `pico ${formatScore(day.scorePeak)} · ${scoreBandLabel(day.band)}`}
                  </span>
                </td>

                <td className="py-3">
                  {day.peakHour && day.peakHourScore !== null ? (
                    <>
                      <span className="font-mono font-semibold text-white tabular-nums">
                        {peakHourLabel(day)}
                      </span>
                      <span className="mt-0.5 block text-[0.625rem] text-white/55">
                        {formatScore(day.peakHourScore)}/10
                      </span>
                    </>
                  ) : (
                    <span className="text-white/50">—</span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <p className="mt-3 text-[0.6875rem] leading-relaxed text-white/50">
        As horas são sempre apresentadas em hora de Portugal continental
        (Europe/Lisbon), incluindo a mudança de hora. Dias com poucas horas de
        dados utilizáveis têm pontuação menos fiável — a coluna de pontuação
        indica o pico, que pode ocorrer numa única hora.
      </p>
    </div>
  );
}

function Th({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <th
      scope="col"
      className={cx(          "pb-2.5 text-[0.625rem] font-semibold tracking-[0.1em] text-white/55 uppercase",
        className,
      )}
    >
      {children}
    </th>
  );
}
