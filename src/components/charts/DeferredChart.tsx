"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import type { AreaChartProps } from "./AreaChart";

const InteractiveChart = dynamic(() => import("./AreaChart").then((module) => module.AreaChart));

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
      <noscript><InteractiveChart {...props} /></noscript>
    </div>
  );
}
