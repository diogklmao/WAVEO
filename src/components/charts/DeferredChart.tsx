"use client";

import dynamic from "next/dynamic";
import { createContext, useContext } from "react";
import type { AreaChartProps } from "./AreaChart";

export const ChartLayout = createContext({ visible: true, height: 240 });

const InteractiveChart = dynamic(() => import("./AreaChart").then((module) => module.AreaChart), {
  loading: () => null, // Suspender só o gráfico, mantendo o boletim visível.
});
// O browser lê noscript como texto e não consegue resolver marcadores de
// streaming. Só o servidor precisa do módulo síncrono para enviar o SVG completo.
const StaticChart = typeof window === "undefined"
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  ? (require("./AreaChart") as typeof import("./AreaChart")).AreaChart
  : null;

/** Os valores já estão no boletim. Só o desenho interativo espera pelo scroll. */
export function DeferredChart(props: AreaChartProps) {
  const layout = useContext(ChartLayout);
  const height = props.height ?? layout.height;
  return (
    <div className="chart-frame" style={{ minHeight: `calc(${height}px + var(--chart-extras))` }}>
      {layout.visible && <InteractiveChart {...props} height={height} />}
      <noscript>{StaticChart && <StaticChart {...props} height={height} />}</noscript>
    </div>
  );
}
