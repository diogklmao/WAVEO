"use client";

/**
 * WAVEO — gráfico de séries temporais.
 *
 * Um único componente cobre ondas, período, vento e marés. As decisões que
 * importam:
 *
 *  - desenha em píxeis reais (largura medida) e não a partir de um `viewBox`
 *    esticado, para que as etiquetas dos eixos continuem legíveis no telemóvel;
 *  - quebra a linha nos valores em falta em vez de interpolar, porque uma linha
 *    contínua sobre um vazio afirmaria um valor que não conhecemos;
 *  - assinala a hora atual e a melhor janela, para ligar o gráfico à leitura
 *    que o utilizador faz do resto do painel.
 */

import { GlassSurface } from "@/components/ui/GlassSurface";
import { HourSelection } from "./ChartSelector";
import { useContext, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import {
  closeToBaseline,
  dayBoundaryIndices,
  indexNearestTo,
  labelIndices,
  linearScale,
  niceTicks,
  padDomain,
  segmentise,
  smoothPath,
  type ChartSeries,
  type ChartColumn,
} from "./chart-utils";
import { useElementWidth } from "./useElementWidth";
import { formatDecimal, formatInteger } from "@/lib/format";
import { formatPortugalTime, portugalDayKey, relativeDayLabel, weekdayAbbrev } from "@/lib/time";

export interface HighlightBand {
  fromEpochMs: number;
  toEpochMs: number;
  label?: string;
}

export interface BearingMarker {
  epochMs: number;
  bearing: number;
  color?: string;
  label?: string;
}

/** Marca pontual no topo do gráfico — usado para preia-mar e baixa-mar. */
export interface ChartAnnotation {
  epochMs: number;
  label: string;
  tone?: "high" | "low" | "neutral";
}

/**
 * Faixa horizontal de referência. É como o gráfico comunica o que o spot
 * *prefere* — a janela ideal de altura de onda ou de período — em vez de
 * mostrar apenas o que o mar está a fazer.
 */
export interface ValueBand {
  from: number;
  to: number;
  label?: string;
  color?: string;
}

export interface AreaChartProps {
  columns: ChartColumn[];
  timeline: number[];
  ariaLabel: string;
  nowEpochMs: number;
  height?: number;
  yTickCount?: number;
  /** Força o fundo do eixo a este valor (0 para alturas de onda). */
  yFloor?: number;
  /** Valor usado como base do preenchimento. Por omissão, o mínimo do eixo. */
  baselineValue?: number;
  highlight?: HighlightBand | null;
  bearingMarkers?: BearingMarker[];
  annotations?: ChartAnnotation[];
  /** Faixas horizontais de referência (janela ideal do spot). */
  yBands?: ValueBand[];
  /**
   * Como formatar as marcas do eixo vertical. É um descritor, e não uma função,
   * para que o gráfico possa ser alimentado por um Server Component — funções
   * não atravessam a fronteira servidor/cliente.
   */
  yFormat?: "decimal" | "integer";
  /**
   * Unidade das ordenadas. É apresentada uma vez, no canto do eixo, em vez de
   * repetida em cada marca — mantém as etiquetas estreitas e a unidade
   * explícita, como o resto da aplicação.
   */
  yUnit?: string;
  /** Mostra a legenda por cima do gráfico. */
  showLegend?: boolean;
  emptyMessage?: string;
}

const PADDING = { top: 22, right: 18, bottom: 30, left: 48 } as const;

/**
 * Identificador do gradiente de preenchimento. Inclui a cor para que duas
 * séries com o mesmo `id` mas cores diferentes — em gráficos distintos na
 * mesma página — não colidam no `<defs>` do SVG.
 */
function gradientIdFor(item: ChartSeries): string {
  return `waveo-fill-${item.id}-${item.color.replace(/[^a-zA-Z0-9]/g, "")}`;
}

export function AreaChart({
  columns,
  timeline,
  ariaLabel,
  nowEpochMs,
  height = 240,
  yTickCount = 4,
  yFloor,
  baselineValue,
  highlight = null,
  bearingMarkers,
  annotations,
  yBands,
  yFormat = "decimal",
  yUnit,
  showLegend = true,
  emptyMessage = "Sem dados para apresentar neste período.",
}: AreaChartProps) {
  const series = useMemo(() => columns.map(({ values, ...style }) => ({
    ...style, points: values.map((value, i) => ({ epochMs: timeline[i]!, value })),
  })), [columns, timeline]);
  const { ref: containerRef, width } = useElementWidth<HTMLDivElement>(720);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [pointerIndex, setPointerIndex] = useState<number | null>(null);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const selection = useContext(HourSelection);
  const hoverIndex = pointerIndex ?? selection?.index ?? selectedIndex;

  const epochs = timeline;

  const values = useMemo(() => {
    const collected: number[] = [];
    for (const item of series) {
      for (const point of item.points) {
        if (point.value !== null && Number.isFinite(point.value)) collected.push(point.value);
      }
    }
    return collected;
  }, [series]);

  const plotWidth = Math.max(0, width - PADDING.left - PADDING.right);
  const plotHeight = Math.max(0, height - PADDING.top - PADDING.bottom);

  const domain = useMemo((): [number, number] => {
    if (values.length === 0) return [0, 1];
    let min = Math.min(...values);
    let max = Math.max(...values);
    if (yFloor !== undefined) min = Math.min(yFloor, min);
    [min, max] = padDomain(min, max, 0.12);
    if (yFloor !== undefined && min > yFloor) min = yFloor;
    return [min, max];
  }, [values, yFloor]);

  const yScale = useMemo(
    () => linearScale(domain[0], domain[1], PADDING.top + plotHeight, PADDING.top),
    [domain, plotHeight],
  );

  const formatY = yFormat === "integer" ? formatInteger : formatDecimal;

  const xForIndex = (index: number) => xForFraction(fractionForEpoch(epochs[index]!) ?? 0.5);

  const fractionForEpoch = (epochMs: number): number | null => {
    const first = epochs[0];
    const last = epochs[epochs.length - 1];
    if (first === undefined || last === undefined || last === first) return null;
    return (epochMs - first) / (last - first);
  };

  const xForFraction = (fraction: number): number => PADDING.left + fraction * plotWidth;

  const ticks = useMemo(() => niceTicks(domain[0], domain[1], yTickCount), [domain, yTickCount]);

  const dayBoundaries = useMemo(
    () => dayBoundaryIndices(epochs, portugalDayKey),
    [epochs],
  );

  const xLabels = useMemo(() => labelIndices(epochs.length, width < 520 ? 4 : 7), [epochs.length, width]);

  const baselineY = yScale(baselineValue ?? domain[0]);
  // O cursor muda a leitura, mas não muda a geometria das curvas.
  const paths = useMemo(() => {
    const first = epochs[0];
    const last = epochs[epochs.length - 1];
    const x = (time: number) => first === undefined || last === undefined || first === last
      ? PADDING.left
      : PADDING.left + ((time - first) / (last - first)) * plotWidth;
    return series.map((item) => ({
      item,
      segments: segmentise(item.points, x, yScale).map((segment) => {
        const line = smoothPath(segment);
        return { line, fill: item.kind === "line" ? null : closeToBaseline(line, segment, baselineY) };
      }),
    }));
  }, [epochs, series, plotWidth, yScale, baselineY]);
  const nowFraction = fractionForEpoch(nowEpochMs);
  const bearingStride = Math.max(1, Math.ceil((bearingMarkers?.length ?? 0) * 16 / plotWidth));
  const showTideTimes = plotWidth >= 54 * (epochs.length - 1) / 12;

  const hasData = values.length > 0 && epochs.length > 0;

  const hoverEpoch = hoverIndex === null ? null : (epochs[hoverIndex] ?? null);

  const readingIndex = Math.min(hoverIndex ?? 0, Math.max(0, epochs.length - 1));
  const readingEpoch = epochs[readingIndex];
  const reading = selection || readingEpoch === undefined ? "" : [
    relativeDayLabel(readingEpoch, nowEpochMs),
    formatPortugalTime(readingEpoch),
    ...series.map((item) => {
      const value = item.points[readingIndex]?.value;
      return `${item.label} ${value == null ? "sem dados" : `${formatY(value)} ${yUnit ?? ""}`}`;
    }),
  ].join(", ");

  const handlePointer = (event: ReactPointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg || epochs.length === 0 || plotWidth <= 0) return;
    const rect = svg.getBoundingClientRect();
    if (rect.width === 0) return;
    const localX = ((event.clientX - rect.left) / rect.width) * width;
    const ratio = (localX - PADDING.left) / plotWidth;
    const index = indexNearestTo(epochs, epochs[0]! + ratio * (epochs[epochs.length - 1]! - epochs[0]!));
    if (index === null) return;
    if (selection && event.pointerType === "touch") {
      if (event.type === "pointerup") selection.select(index);
      return;
    }
    if (selection && event.buttons === 1) selection.select(index);
    setPointerIndex(index);
  };

  return (
    <div className="w-full">
      {/* Leitura do ponto sob o cursor. Fica acima do gráfico, e não numa
          bolha flutuante, para não tapar a série que está a descrever. */}
      <GlassSurface className="chart-reading">
        {hoverEpoch !== null ? (
          <>
            <span className="font-mono text-xs font-semibold text-white tabular-nums">
              {relativeDayLabel(hoverEpoch, nowEpochMs)} · {formatPortugalTime(hoverEpoch)}
            </span>
            {series.map((item) => {
              const point = item.points[hoverIndex ?? -1];
              const value = point?.value ?? null;
              return (
                <span key={item.id} className="flex items-center gap-1.5 text-xs text-white">
                  <span
                    aria-hidden="true"
                    className="size-2 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="text-white/80">{item.label}</span>
                  <span className="font-mono font-semibold tabular-nums">
                    {value === null || !Number.isFinite(value)
                      ? "—"
                      : yUnit
                        ? `${formatY(value)} ${yUnit}`
                        : formatY(value)}
                  </span>
                </span>
              );
            })}
          </>
        ) : (
          <span className="text-xs text-white/55">
            Toque na curva ou escolha a hora no seletor.
          </span>
        )}
      </GlassSurface>

      <div ref={containerRef} className="w-full">
        {hasData ? (
          <svg
            ref={svgRef}
            width={width}
            height={height}
            viewBox={`0 0 ${width} ${height}`}
            role="img"
            aria-label={ariaLabel}
            className="max-w-full touch-pan-y select-none"
            onPointerMove={handlePointer}
            onPointerDown={handlePointer}
            onPointerUp={event => {
              if (selection && event.pointerType === "touch") handlePointer(event);
            }}
            onPointerCancel={() => setPointerIndex(null)}
            onPointerLeave={() => setPointerIndex(null)}
          >
            <defs>
              {series.map((item) => (
                <linearGradient
                  key={item.id}
                  id={gradientIdFor(item)}
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop offset="0%" stopColor={item.color} stopOpacity={item.subdued ? 0.12 : 0.32} />
                  <stop offset="100%" stopColor={item.color} stopOpacity={0} />
                </linearGradient>
              ))}
            </defs>

            {/* Período já passado: mais apagado, para deixar claro que a
                previsão começa agora. */}
            {nowFraction !== null && nowFraction > 0 ? (
              <rect
                x={PADDING.left}
                y={PADDING.top}
                width={Math.max(0, xForFraction(Math.min(1, nowFraction)) - PADDING.left)}
                height={plotHeight}
                fill="rgba(4, 10, 24, 0.35)"
              />
            ) : null}

            {/* Janela ideal do spot, como faixa de fundo */}
            {yBands && yBands.length > 0 ? (
              <g pointerEvents="none">
                {yBands.map((band) => {
                  const yTop = yScale(Math.max(band.from, band.to));
                  const yBottom = yScale(Math.min(band.from, band.to));
                  return (
                    <g key={`band-${band.from}-${band.to}`}>
                      <rect
                        x={PADDING.left}
                        y={yTop}
                        width={plotWidth}
                        height={Math.max(1, yBottom - yTop)}
                        fill={band.color ?? "rgba(20, 144, 122, 0.12)"}
                      />
                      {band.label ? (
                        <text
                          x={PADDING.left + plotWidth - 6}
                          y={yTop + 11}
                          textAnchor="end"
                          className="fill-emerald-200 text-[0.6875rem] font-semibold tracking-wide"
                        >
                          {band.label}
                        </text>
                      ) : null}
                    </g>
                  );
                })}
              </g>
            ) : null}

            {/* Melhor janela para surfar */}
            {highlight
              ? (() => {
                  const fromF = fractionForEpoch(highlight.fromEpochMs);
                  const toF = fractionForEpoch(highlight.toEpochMs);
                  if (fromF === null || toF === null) return null;
                  const x1 = xForFraction(Math.max(0, Math.min(fromF, toF)));
                  const x2 = xForFraction(Math.min(1, Math.max(fromF, toF)));
                  const middle = (x1 + x2) / 2;
                  const nowX = nowFraction === null ? null : xForFraction(nowFraction);
                  const fitsLabel = middle <= width - 45 && (nowX === null || Math.abs(middle - nowX) > 61);
                  return (
                    <g>
                      <rect
                        x={x1}
                        y={PADDING.top}
                        width={Math.max(2, x2 - x1)}
                        height={plotHeight}
                        fill="rgba(47, 178, 201, 0.16)"
                        stroke="rgba(14, 143, 168, 0.5)"
                        strokeWidth={1}
                        rx={4}
                      />
                      {highlight.label && fitsLabel ? (
                        <text
                          x={middle}
                          y={PADDING.top - 7}
                          textAnchor="middle"
                          className="fill-cyan-100 text-[0.6875rem] font-semibold tracking-wide"
                        >
                          {highlight.label}
                        </text>
                      ) : null}
                    </g>
                  );
                })()
              : null}

            {/* Unidade do eixo vertical */}
            {yUnit ? (
              <text
                x={PADDING.left - 8}
                y={PADDING.top - 10}
                textAnchor="end"
                className="fill-white/50 text-[0.6875rem] font-semibold tracking-wide"
              >
                {yUnit}
              </text>
            ) : null}

            {/* Grelha horizontal */}
            {ticks.map((tick) => {
              const y = yScale(tick);
              if (y < PADDING.top - 1 || y > PADDING.top + plotHeight + 1) return null;
              return (
                <g key={tick}>
                  <line
                    x1={PADDING.left}
                    y1={y}
                    x2={PADDING.left + plotWidth}
                    y2={y}
                    stroke="var(--plot-grid, rgba(255, 255, 255, 0.14))"
                    strokeWidth={1}
                  />
                  <text
                    x={PADDING.left - 8}
                    y={y}
                    textAnchor="end"
                    dominantBaseline="central"
                    className="fill-white/65 font-mono text-[0.6875rem] tabular-nums"
                  >
                    {formatY(tick)}
                  </text>
                </g>
              );
            })}

            {/* Fronteiras de dia */}
            {dayBoundaries.map((index) => {
              const x = xForIndex(index);
              const epoch = epochs[index];
              if (epoch === undefined) return null;
              return (
                <g key={`day-${index}`}>
                  <line
                    x1={x}
                    y1={PADDING.top}
                    x2={x}
                    y2={PADDING.top + plotHeight}
                    stroke="rgba(255, 255, 255, 0.25)"
                    strokeWidth={1}
                    strokeDasharray="3 4"
                  />
                  <text
                    x={x + 5}
                    y={PADDING.top + 10}
                    className="fill-white/50 text-[0.6875rem] font-semibold tracking-wide"
                  >
                    {weekdayAbbrev(epoch)}
                  </text>
                </g>
              );
            })}

            {/* Séries. A posição horizontal é derivada do instante e não do
                índice, para que uma série mais curta do que o eixo continue
                alinhada com as restantes. */}
            {paths.map(({ item, segments }) => (
              <g key={item.id}>
                {segments.map(({ line, fill }, index) => (
                  <g key={index}>
                    {fill && <path d={fill} fill={`url(#${gradientIdFor(item)})`} />}
                    <path d={line} fill="none" stroke={item.color}
                      strokeWidth={item.subdued ? 1.75 : 2.6} strokeLinecap="round" strokeLinejoin="round"
                      strokeDasharray={item.dashed ? "5 4" : undefined} opacity={item.subdued ? 0.85 : 1} />
                  </g>
                ))}
              </g>
            ))}

            {/* Preia-mar e baixa-mar. O marcador fica encostado ao topo ou ao
                fundo da área de desenho, porque é aí que a maré está. */}
            {annotations && annotations.length > 0 ? (
              <g pointerEvents="none">
                {annotations.map((annotation) => {
                  const fraction = fractionForEpoch(annotation.epochMs);
                  if (fraction === null || fraction < 0 || fraction > 1) return null;
                  const x = xForFraction(fraction);
                  const isHigh = annotation.tone !== "low";
                  const y = isHigh ? PADDING.top : PADDING.top + plotHeight;
                  const direction = isHigh ? 1 : -1;
                  return (
                    <g key={`annotation-${annotation.epochMs}`}>
                      <title>{annotation.label}</title>
                      <circle
                        cx={x}
                        cy={y}
                        r={3}
                        fill={isHigh ? "#22d3ee" : "#94a3b8"}
                      />
                      {showTideTimes && <text
                        x={Math.min(width - 25, Math.max(25, x))}
                        y={y + direction * 14}
                        textAnchor="middle"
                        dominantBaseline={isHigh ? "hanging" : "auto"}
                        className={`text-[0.6875rem] font-semibold tabular-nums ${
                          isHigh ? "fill-cyan-100" : "fill-white/60"
                        }`}
                      >
                        {annotation.label}
                      </text>}
                    </g>
                  );
                })}
              </g>
            ) : null}

            {/* Direções do vento ao longo do tempo */}
            {bearingMarkers && bearingMarkers.length > 0
              ? bearingMarkers.map((marker, index) => {
                  if (index % bearingStride !== 0) return null;
                  const fraction = fractionForEpoch(marker.epochMs);
                  if (fraction === null) return null;
                  const x = xForFraction(fraction);
                  const y = PADDING.top + plotHeight + 7;
                  return (
                    <g
                      key={`bearing-${marker.epochMs}`}
                      transform={`translate(${x} ${y}) rotate(${marker.bearing})`}
                      opacity={0.85}
                    >
                      <path
                        d="M0 5 L0 -5 M-2.4 -2.2 L0 -5 L2.4 -2.2"
                        fill="none"
                        stroke={marker.color ?? "#f59e0b"}
                        strokeWidth={1.3}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </g>
                  );
                })
              : null}

            {/* Hora atual */}
            {nowFraction !== null && nowFraction >= 0 && nowFraction <= 1 ? (
              <g>
                <line
                  x1={xForFraction(nowFraction)}
                  y1={PADDING.top - 4}
                  x2={xForFraction(nowFraction)}
                  y2={PADDING.top + plotHeight}
                  stroke="rgba(255, 255, 255, 0.6)"
                  strokeWidth={1.5}
                />
                <text
                  x={xForFraction(nowFraction)}
                  y={PADDING.top - 8}
                  textAnchor="middle"
                  className="fill-white text-[0.6875rem] font-semibold tracking-wide"
                >
                  agora
                </text>
              </g>
            ) : null}

            {/* Etiquetas do eixo horizontal */}
            {xLabels.map((index) => {
              const epoch = epochs[index];
              if (epoch === undefined) return null;
              const x = xForIndex(index);
              const anchor = index === 0 ? "start" : index === epochs.length - 1 ? "end" : "middle";
              return (
                <text
                  key={`x-${index}`}
                  x={x}
                  y={PADDING.top + plotHeight + 22}
                  textAnchor={anchor}
                  className="fill-white/65 font-mono text-[0.6875rem] tabular-nums"
                >
                  {formatPortugalTime(epoch)}
                </text>
              );
            })}

            {selection && selection.index !== hoverIndex && (
              <line x1={xForIndex(selection.index)} x2={xForIndex(selection.index)}
                y1={PADDING.top} y2={PADDING.top + plotHeight} stroke="var(--sun)" />
            )}
            {hoverIndex !== null && hoverEpoch !== null ? (
              <g pointerEvents="none">
                <line
                  x1={xForIndex(hoverIndex)}
                  y1={PADDING.top}
                  x2={xForIndex(hoverIndex)}
                  y2={PADDING.top + plotHeight}
                  stroke={pointerIndex === null || pointerIndex === selection?.index ? "var(--sun)" : "white"}
                  strokeWidth={1}
                />
                {series.map((item) => {
                  const value = item.points[hoverIndex]?.value ?? null;
                  if (value === null || !Number.isFinite(value)) return null;
                  return (
                    <circle
                      key={`dot-${item.id}`}
                      cx={xForIndex(hoverIndex)}
                      cy={yScale(value)}
                      r={3.5}
                      fill={item.color}
                      stroke="#fffdf8"
                      strokeWidth={1.5}
                    />
                  );
                })}
              </g>
            ) : null}
          </svg>
        ) : (
          <div
            className="flex items-center justify-center rounded-xl border border-dashed border-white/20 bg-white/5 px-4 text-center text-sm text-white/65"
            style={{ height }}
          >
            {emptyMessage}
          </div>
        )}
      </div>

      {!selection && hasData && epochs.length > 1 && (
        <label className="chart-hour-control">
          Escolher hora
          <input type="range" min={0} max={epochs.length - 1} step={1} value={readingIndex}
            aria-valuetext={reading}
            onFocus={() => setSelectedIndex(readingIndex)}
            onChange={(event) => {
              setPointerIndex(null);
              setSelectedIndex(Number(event.currentTarget.value));
            }}
          />
        </label>
      )}

      {showLegend && series.length > 0 ? (
        <ul className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5">
          {series.map((item) => (
            <li key={item.id} className="flex items-center gap-1.5 text-xs text-white/70">
              <span
                aria-hidden="true"
                className="h-0.5 w-4 rounded-full"
                style={{
                  backgroundColor: item.color,
                  opacity: item.subdued ? 0.7 : 1,
                }}
              />
              {item.label}
            </li>
          ))}
          {bearingMarkers && bearingMarkers.length > 0 ? (
            <li className="flex items-center gap-1.5 text-xs text-white/55">
              <span aria-hidden="true" className="text-lime-300">
                ↑
              </span>
              Direção do vento (aponta de onde sopra)
            </li>
          ) : null}
        </ul>
      ) : null}
    </div>
  );
}
