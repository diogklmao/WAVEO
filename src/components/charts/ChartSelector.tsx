"use client";

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

export function ChartSelector({ panels }: { panels: { label: string; chart: ReactNode }[] }) {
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
    <section className="forecast-plots" aria-labelledby={`${id}-heading`}>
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
      {panels.map(({ label, chart }, index) => (
        <div key={label} role="tabpanel" hidden={selected !== index} tabIndex={0}
          id={`${id}-plot-${index}`} aria-labelledby={`${id}-tab-${index}`}>
          {selected === index && chart}
        </div>
      ))}
    </section>
  );
}
