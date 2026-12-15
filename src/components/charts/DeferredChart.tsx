"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import type { AreaChartProps } from "./AreaChart";

const InteractiveChart = dynamic(() => import("./AreaChart").then((module) => module.AreaChart));
// O browser lê noscript como texto e não consegue resolver marcadores de
// streaming. Só o servidor precisa do módulo síncrono para enviar o SVG completo.
const StaticChart = typeof window === "undefined"
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  ? (require("./AreaChart") as typeof import("./AreaChart")).AreaChart
  : null;

/** Os valores já estão no boletim. Só o desenho interativo espera pelo scroll. */
export function DeferredChart(props: AreaChartProps) {
  const frame = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const element = frame.current;
    if (!element || visible) return;
    if (!window.IntersectionObserver) {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) setVisible(true);
    }, { rootMargin: "250px" });
    observer.observe(element);
    return () => observer.disconnect();
  }, [visible]);

  return (
    <div ref={frame} style={{ minHeight: (props.height ?? 240) + 72 }}>
      {visible && <InteractiveChart {...props} />}
      <noscript>{StaticChart && <StaticChart {...props} />}</noscript>
    </div>
  );
}
