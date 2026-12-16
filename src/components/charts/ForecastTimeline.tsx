"use client";

import { memo, useMemo } from "react";
import { IconArrowRight, IconMoon, IconSun } from "@/components/icons";
import { ElasticSlider } from "@/components/ui/ElasticSlider";
import { formatDirectionShort, formatKmh, formatMeters, formatScoreOutOfTen, formatSeconds, tideStageLabel } from "@/lib/format";
import { formatPortugalTime, portugalDayKey, relativeDayLabel, weekdayAbbrev } from "@/lib/time";
import type { SurfWindow, TideState } from "@/lib/types";
import { dayBoundaryIndices } from "./chart-utils";

type Reading = [
  wave: number | null, period: number | null, swell: number | null, swellDirection: number | null,
  wind: number | null, windDirection: number | null, tide: number | null, stage: TideState["stage"],
  score: number | null, daylight: boolean | null,
];

export interface ForecastScale {
  epochs: number[];
  readings: Reading[];
  best: Pick<SurfWindow, "startEpochMs" | "endEpochMs" | "headline"> | null;
  nowEpochMs: number;
}

const Markings = memo(function Markings({ epochs, readings, best, current, first }: ForecastScale & {
  current: number;
  first: number;
}) {
  const at = (index: number) => index / (epochs.length - 1) * 100 + "%";
  const stops: string[] = [];
  readings.forEach((entry, index) => {
    const daylight = entry[9];
    if (index && daylight === readings[index - 1]?.[9]) return;
    const color = daylight == null ? "#81879f" : daylight ? "var(--foam)" : "#a489ca";
    const boundary = at(Math.max(0, index - 0.5));
    if (index) stops[stops.length - 1] += " " + boundary;
    stops.push(color + " " + boundary);
  });
  const days = [0, ...dayBoundaryIndices(epochs, portugalDayKey), epochs.length];
  if (stops.length === 1) stops.push(stops[0]!);
  const end = best ? epochs.findIndex(t => t >= best.endEpochMs) : -1;
  const right = end < 0 ? "0%" : at(epochs.length - 1 - end);
  return (
    <>
      <span className="timeline-light" style={{ background: `linear-gradient(to right, ${stops.join(", ")})` }} />
      {days.slice(0, -1).map((start, index) => {
        const last = days[index + 1]! - 1;
        if (last - start < (epochs.length - 1) * 0.08) return null;
        return <span key={start} className="timeline-day" data-alternate={index % 2 === 1} style={{ left: at((start + last) / 2) }}>{weekdayAbbrev(epochs[start]!)}</span>;
      })}
      {current >= 0 && <span className="timeline-now" style={{ left: at(current) }} />}
      {first >= 0 && <span className="timeline-best" style={{ left: at(first), right }} />}
    </>
  );
});

export function ForecastTimeline({ scale, index, current, select }: {
  scale: ForecastScale;
  index: number;
  current: number;
  select: (index: number) => void;
}) {
  const { epochs, readings, nowEpochMs, best } = scale;
  const bestIndex = useMemo(() => best ? epochs.findIndex(t => t >= best.startEpochMs && t < best.endEpochMs) : -1, [epochs, best]);
  const t = epochs[index];
  const entry = readings[index];
  if (!entry || t === undefined) return null;
  const [wave, period, swell, swellDir, wind, windDir, tide, stage, score, daylight] = entry;
  const date = relativeDayLabel(t, nowEpochMs);
  const time = formatPortugalTime(t);
  const metrics = [
    ["Ondas", formatMeters(wave)],
    ["Período", formatSeconds(period)],
    ["Swell", formatMeters(swell), formatDirectionShort(swellDir)],
    ["Vento", formatKmh(wind), formatDirectionShort(windDir)],
    ["Maré", formatMeters(tide), tide == null ? "Sem dados" : tideStageLabel(stage)],
    ["Surf Score", formatScoreOutOfTen(score)],
  ];
  const light = daylight == null ? "" : daylight ? "Dia" : "Noite";
  const label = [index === current ? "Agora" : date, time, light].filter(Boolean).join(" · ");
  return (
    <div data-ocean="subtle" className="forecast-timeline">
      <div className="timeline-heading">
        <strong>{daylight != null && (daylight ? <IconSun size={18} /> : <IconMoon size={18} />)}<span>{label}</span></strong>
        {current >= 0 && <button type="button" onClick={() => select(current)} aria-pressed={index === current}>Agora</button>}
      </div>
      {epochs.length > 1 && <div className="timeline-control">
        <button type="button" aria-label="Hora anterior" disabled={!index} onClick={() => select(index - 1)}><IconArrowRight size={18} className="rotate-180" /></button>
        <ElasticSlider label="Escolher hora da previsão" value={index} max={epochs.length - 1} tooltip={time}
          valueText={label} onChange={select}>
          <Markings {...scale} current={current} first={bestIndex} />
        </ElasticSlider>
        <button type="button" aria-label="Hora seguinte" disabled={index === epochs.length - 1} onClick={() => select(index + 1)}><IconArrowRight size={18} /></button>
      </div>}
      <dl aria-label={label} aria-live="polite" aria-atomic="true">
        {metrics.map(([name, value, note]) => <div key={name}><dt>{name}</dt><dd>{value}{note && <small>{note}</small>}</dd></div>)}
      </dl>
      {best && bestIndex >= 0 && <button className="timeline-window" type="button" onClick={() => select(bestIndex)}>
        Melhor janela · {best.headline} <IconArrowRight size={16} />
      </button>}
    </div>
  );
}
