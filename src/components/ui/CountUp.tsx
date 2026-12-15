"use client";

// React Bits CountUp, modo count, David Haz. /licenses/react-bits-flip-card.md
import { useLayoutEffect, useRef } from "react";
import {
  formatDecimal, formatInteger, formatKmh, formatMeters, formatScore, formatSeconds,
} from "@/lib/format";
import { spotMotion, whileVisible } from "./spot-motion";

const formats = {
  score: formatScore, meters: formatMeters, seconds: formatSeconds,
  kmh: formatKmh, decimal: formatDecimal, integer: formatInteger,
};

type Props = {
  to: number | null | undefined;
  format: keyof typeof formats;
};

export function CountUp({ to, format }: Props) {
  const value = to != null && Number.isFinite(to) ? to : null;
  const valueRef = useRef(value);
  const textRef = useRef<HTMLSpanElement>(null);
  const formatValue = formats[format];
  const finalText = value === null ? "—" : formatValue(value);

  useLayoutEffect(() => {
    const text = textRef.current;
    const from = valueRef.current;
    valueRef.current = value;
    if (!text || value === null || from === null || formatValue(from) === finalText) return;

    let frame = 0;
    const finish = () => {
      cancelAnimationFrame(frame);
      unwatch?.();
      delete text.dataset.reading;
      valueRef.current = value;
    };
    const unwatch = whileVisible(text, finish);
    if (!unwatch) return;
    const duration = format === "score" ? spotMotion.score : spotMotion.reading;
    const start = performance.now();
    const render = (now: number) => {
      const progress = Math.max(0, (now - start) / duration);
      if (progress >= 1) return finish();
      const eased = 1 - (1 - progress) ** 3;
      valueRef.current = from + (value - from) * eased;
      const reading = formatValue(valueRef.current);
      if (text.dataset.reading !== reading) text.dataset.reading = reading;
      frame = requestAnimationFrame(render);
    };
    render(start);
    return () => {
      // Uma nova previsão parte do valor em curso, mesmo a meio da contagem.
      cancelAnimationFrame(frame);
      unwatch();
      delete text.dataset.reading;
    };
  }, [value, format, formatValue, finalText]);

  // A camada estática reserva a largura final e é a única leitura acessível.
  return (
    <span className="spot-count">
      <span ref={textRef} aria-hidden="true" />
      <span>{finalText}</span>
    </span>
  );
}
