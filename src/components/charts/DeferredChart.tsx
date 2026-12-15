"use client";

import dynamic from "next/dynamic";
import { createContext, useContext } from "react";
import type { AreaChartProps } from "./AreaChart";

export const ChartActive = createContext(true);

const InteractiveChart = dynamic(() => import("./AreaChart").then((module) => module.AreaChart));
// O browser lê noscript como texto e não consegue resolver marcadores de
// streaming. Só o servidor precisa do módulo síncrono para enviar o SVG completo.
const StaticChart = typeof window === "undefined"
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  ? (require("./AreaChart") as typeof import("./AreaChart")).AreaChart
  : null;

/** Os valores já estão no boletim. Só o desenho interativo espera pelo scroll. */
export function DeferredChart(props: AreaChartProps) {
  const visible = useContext(ChartActive);
  return (
    <div className="chart-frame" style={{ minHeight: `calc(${props.height ?? 240}px + var(--chart-extras))` }}>
      {visible && <InteractiveChart {...props} />}
      <noscript>{StaticChart && <StaticChart {...props} />}</noscript>
    </div>
  );
}
