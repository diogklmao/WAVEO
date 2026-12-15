"use client";

import { useRef, type PointerEvent, type ReactNode } from "react";
import { spotMotion } from "./spot-motion";

// React Bits ElasticSlider · David Haz · /licenses/react-bits-flip-card.md
function rubber(distance: number, limit: number) {
  return 2 * (1 / (1 + Math.exp(-distance / limit)) - 0.5) * limit;
}

export function ElasticSlider({ value, max, label, valueText, tooltip, onChange, children }: {
  value: number;
  max: number;
  label: string;
  valueText: string;
  tooltip: string;
  onChange: (value: number) => void;
  children: ReactNode;
}) {
  const rail = useRef<HTMLDivElement>(null);
  const bounds = useRef<DOMRect | null>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const position = (value / max) * 100 + "%";

  function stretch(event: PointerEvent<HTMLInputElement>) {
    const rect = bounds.current;
    if (!rect || !rail.current || !event.isPrimary || !event.buttons || !rect.width) return;
    if (touch.current) {
      const dx = Math.abs(event.clientX - touch.current.x);
      const dy = Math.abs(event.clientY - touch.current.y);
      if (dx <= Math.max(5, dy)) return;
      touch.current = null;
    }
    const over = event.clientX - Math.max(rect.left, Math.min(event.clientX, rect.right));
    const extra = rubber(Math.abs(over), spotMotion.stretch);
    rail.current.style.transformOrigin = over < 0 ? "right" : "left";
    rail.current.style.transform = extra ? `scaleX(${1 + extra / rect.width})` : "";
  }

  function release() {
    touch.current = null;
    bounds.current = null;
    if (rail.current) rail.current.style.transform = "";
  }

  return (
    <div className="elastic-slider">
      <div ref={rail} className="elastic-rail" aria-hidden="true">
        {children}
        <span className="elastic-thumb" style={{ left: position }} />
        <span className="elastic-time" style={{ left: `clamp(1.65rem, ${position}, 100% - 1.65rem)` }}>{tooltip}</span>
      </div>
      <input type="range" min={0} max={max} step={1} value={value}
        aria-label={label} aria-valuetext={valueText}
        onChange={(event) => {
          if (!touch.current) onChange(event.currentTarget.valueAsNumber);
        }}
        onPointerDown={(event) => {
          if (!event.isPrimary || event.button !== 0 || !rail.current) return;
          if (event.pointerType === "touch") touch.current = { x: event.clientX, y: event.clientY };
          event.currentTarget.setPointerCapture(event.pointerId);
          bounds.current = rail.current.getBoundingClientRect();
        }}
        onPointerMove={stretch}
        onPointerUp={event => {
          const rect = bounds.current;
          if (!event.isPrimary || !touch.current || !rect?.width) return;
          const ratio = (event.clientX - rect.left) / rect.width;
          onChange(Math.round(max * Math.max(0, Math.min(1, ratio))));
        }}
        onLostPointerCapture={release}
        onPointerCancel={release}
      />
    </div>
  );
}
