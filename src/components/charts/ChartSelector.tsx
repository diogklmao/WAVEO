"use client";

import dynamic from "next/dynamic";
import { createContext, useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

import { currentPortugalHourStart } from "@/lib/time";
import { ChartLayout } from "./DeferredChart";
import type { ForecastScale } from "./ForecastTimeline";
import "./timeline.css";

const ForecastTimeline = dynamic(() => import("./ForecastTimeline").then(module => module.ForecastTimeline), {
  loading: () => null, // A timeline-slot já reserva a altura durante a importação.
});

export const HourSelection = createContext<{ index: number; select: (index: number) => void } | null>(null);

export function ChartSelector({ panels, scale, compact = false }: {
  compact?: boolean;
  panels: { label: string; chart: ReactNode }[];
  scale: ForecastScale | null;
}) {
  const frame = useRef<HTMLElement>(null);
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
    }, { rootMargin: "180px" });
    observer.observe(element);
    return () => observer.disconnect();
  }, [visible]);

  const [epoch, setEpoch] = useState<number | null>(null);
  const current = scale ? scale.epochs.indexOf(currentPortugalHourStart(scale.nowEpochMs)) : -1;
  const chosen = scale && epoch !== null ? scale.epochs.indexOf(epoch) : -1;
  const hourIndex = chosen >= 0 ? chosen : Math.max(0, current);
  function select(index: number) {
    setEpoch(index === current ? null : scale?.epochs[index] ?? null);
  }

  const id = useId();
  const [selected, setSelected] = useState(0);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  function navigate(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next: number;
    switch (event.key) {
      case "ArrowRight": next = (index + 1) % panels.length; break;
      case "ArrowLeft": next = (index + panels.length - 1) % panels.length; break;
      case "Home": next = 0; break;
      case "End": next = panels.length - 1; break;
      default: return;
    }
    event.preventDefault();
    setSelected(next);
    buttons.current[next]?.focus();
  }

  return (
    <section ref={frame} data-ocean="chart" className="forecast-plots" aria-labelledby={`${id}-heading`}>
      <header>
        <h2 id={`${id}-heading`}>Evolução da previsão</h2>
        <div className="forecast-plot-tabs" role="tablist" aria-label="Variável da previsão">
          {panels.map(({ label }, index) => (
            <button key={label} type="button" ref={(el) => { buttons.current[index] = el; }}
              role="tab" id={`${id}-tab-${index}`} aria-controls={`${id}-plot-${index}`}
              aria-selected={selected === index} tabIndex={selected === index ? 0 : -1}
              onClick={() => setSelected(index)} onKeyDown={(event) => navigate(event, index)}>
              {label}
            </button>
          ))}
        </div>
      </header>
      <ChartLayout.Provider value={{ visible, height: compact ? 218 : 240 }}>
        {panels.map(({ label, chart }, index) => (
          <div key={label} role="tabpanel" hidden={selected !== index} tabIndex={0}
            id={`${id}-plot-${index}`} aria-labelledby={`${id}-tab-${index}`}>
            {selected === index && (
              <HourSelection.Provider value={scale ? { index: hourIndex, select } : null}>
                {chart}
              </HourSelection.Provider>
            )}
          </div>
        ))}
      </ChartLayout.Provider>
      {scale && scale.epochs.length > 0 && (
        <div className="timeline-slot" data-window={Boolean(scale.best)}>
          {visible && <ForecastTimeline scale={scale} current={current} index={hourIndex} select={select} />}
        </div>
      )}
    </section>
  );
}
