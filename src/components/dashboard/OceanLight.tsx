"use client";

import { useEffect, useRef } from "react";
import { lightDevice } from "@/components/ui/spot-motion";

// React Bits · Glare Hover, Border Glow e Spotlight Card (David Haz).
// Uma só posição para a luz e a aresta, sem estado React por movimento.
export function OceanLight() {
  const marker = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const root = marker.current?.parentElement;
    if (!root || lightDevice() || !matchMedia("(any-hover: hover)").matches) return;
    const fine = matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) and (not (prefers-reduced-transparency: reduce))");
    let frame = 0;
    let active: HTMLElement | null = null;
    let x = 0;
    let y = 0;

    function clear() {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      active?.removeAttribute("data-lit");
      active = null;
    }
    function paint() {
      frame = 0;
      if (!active) return;
      const rect = active.getBoundingClientRect();
      if (rect.bottom <= 0 || rect.top >= innerHeight) return clear();
      active.style.setProperty("--light-x", Math.round(x - rect.left) + "px");
      active.style.setProperty("--light-y", Math.round(y - rect.top) + "px");
      if (!active.hasAttribute("data-lit")) active.setAttribute("data-lit", "");
    }
    function move(event: PointerEvent) {
      if (!fine.matches || event.pointerType !== "mouse" || !(event.target instanceof Element)) return;
      const panel = event.target.closest<HTMLElement>(
        '[data-ocean="panel"],[data-ocean="interactive"],[data-ocean="chart"],.provider-status',
      );
      if (panel !== active) clear();
      if (!panel) return;
      active = panel;
      x = event.clientX;
      y = event.clientY;
      if (!frame) frame = requestAnimationFrame(paint);
    }

    root.addEventListener("pointermove", move, { passive: true });
    root.addEventListener("pointerleave", clear);
    window.addEventListener("scroll", clear, { passive: true });
    fine.addEventListener("change", clear);
    return () => {
      clear();
      root.removeEventListener("pointermove", move);
      root.removeEventListener("pointerleave", clear);
      window.removeEventListener("scroll", clear);
      fine.removeEventListener("change", clear);
    };
  }, []);

  return <span hidden ref={marker} />;
}
