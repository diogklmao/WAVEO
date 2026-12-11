"use client";

import { useEffect, useRef } from "react";
import type { createWaterlineRenderer } from "./waterline-renderer";

const staticMaterial = "(prefers-reduced-motion: reduce), (prefers-reduced-transparency: reduce), (prefers-contrast: more), (forced-colors: active), (update: slow)";

/** Enhances the CSS indicator after interaction. The rail and its links own the selection. */
export function Waterline() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const rail = canvas.parentElement!;
    const preferences = matchMedia(staticMaterial);
    let renderer: ReturnType<typeof createWaterlineRenderer> = null;
    let loading = false;
    let failed = false;
    let disposed = false;
    let visible = false;
    let frame = 0;
    let index = Number(rail.dataset.selection);
    let width = rail.clientWidth;
    let height = rail.clientHeight;
    const count = rail.querySelectorAll("a").length;
    const centre = () => (index + .5) * width / count;
    let x = centre(), tail = x, satellite = x;
    let split = false;
    let last = 0, started = 0, rippleX = x, rippleY = height / 2;

    function allowed() {
      return !disposed && visible && !document.hidden && !preferences.matches && index >= 0;
    }
    function rest() {
      cancelAnimationFrame(frame);
      frame = 0;
      x = tail = satellite = centre();
      split = false;
      rail.removeAttribute("data-water");
    }
    function draw(now: number) {
      frame = 0;
      if (!renderer || !allowed()) { rest(); return; }
      if (now - last < 15) {
        frame = requestAnimationFrame(draw);
        return;
      }
      const dt = Math.min(Math.max(0, now - last), 50) / 1000;
      last = now;
      const target = centre();
      // Separate relaxation times give the leading meniscus and the tail inertia.
      x += (target - x) * -Math.expm1(-17 * dt);
      tail += (target - tail) * -Math.expm1(-8 * dt);
      satellite += (target - satellite) * -Math.expm1(-6.5 * dt);
      const stretch = Math.min(width/count*.18, Math.abs(x-tail)*.24);
      const age = (now-started)/1000;
      const strength = split ? Math.min(1, Math.abs(x-tail)/12) : 0;
      renderer.draw(x, width/count/2 + stretch, tail, satellite, strength, rippleX, rippleY, age);
      if (!rail.hasAttribute("data-water")) rail.dataset.water = "on";
      if (age < .64 || Math.abs(target-satellite) > .35) {
        frame = requestAnimationFrame(draw);
      } else {
        // Return to the same CSS material. The compositor can discard the canvas.
        rest();
      }
    }
    async function wake() {
      if (!allowed() || failed || loading) return;
      if (!renderer) {
        loading = true;
        try {
          const { createWaterlineRenderer } = await import("./waterline-renderer");
          if (!allowed() || failed) return;
          renderer = createWaterlineRenderer(canvas);
          if (!renderer) { failed = true; return; }
          renderer.resize(width, height);
          const transform = getComputedStyle(rail, "::before").transform;
          if (transform !== "none") {
            x = tail = satellite = new DOMMatrixReadOnly(transform).m41 + width/count/2;
          }
        } finally {
          loading = false;
        }
      }
      if (!frame) {
        last = performance.now();
        frame = requestAnimationFrame(draw);
      }
    }
    function start() {
      started = performance.now();
      void wake().catch(() => { failed = true; rest(); });
    }
    function select() {
      const next = Number(rail.dataset.selection);
      if (next === index) return;
      const previous = index;
      index = next;
      if (previous < 0 || !allowed()) { rest(); return; }
      split = Math.abs(centre()-x) > width/count*1.45;
      rippleX = centre();
      rippleY = height/2;
      start();
    }
    function tap(event: PointerEvent) {
      if (event.button !== 0 || !event.isPrimary || !allowed()) return;
      const bounds = rail.getBoundingClientRect();
      rippleX = event.clientX - bounds.left;
      rippleY = event.clientY - bounds.top;
      start();
    }
    function resize() {
      width = rail.clientWidth;
      height = rail.clientHeight;
      rest();
      if (allowed()) renderer?.resize(width, height);
    }
    function visibility() {
      if (allowed()) resize();
      else rest();
    }
    function lost(event: Event) {
      event.preventDefault();
      failed = true;
      renderer = null;
      rest();
    }
    function restored() { failed = false; }
    function cssTravel(event: TransitionEvent) {
      if (event.target === rail && event.pseudoElement === "::before" && event.propertyName === "transform") {
        rail.toggleAttribute("data-travelling", event.type === "transitionrun");
      }
    }
    function preferenceChanged() {
      if (preferences.matches) {
        renderer?.dispose();
        renderer = null;
      }
      visibility();
    }
    const routes = new MutationObserver(select);
    routes.observe(rail, { attributes: true, attributeFilter: ["data-selection"] });
    const bounds = new ResizeObserver(resize);
    bounds.observe(rail);
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? false;
      visibility();
    });
    intersection.observe(rail);
    document.addEventListener("visibilitychange", visibility);
    preferences.addEventListener("change", preferenceChanged);
    rail.addEventListener("pointerdown", tap, { passive: true });
    const transitions = ["transitionrun", "transitionend", "transitioncancel"] as const;
    for (const event of transitions) rail.addEventListener(event, cssTravel);
    canvas.addEventListener("webglcontextlost", lost);
    canvas.addEventListener("webglcontextrestored", restored);
    return () => {
      disposed = true;
      rest();
      routes.disconnect();
      bounds.disconnect();
      intersection.disconnect();
      document.removeEventListener("visibilitychange", visibility);
      preferences.removeEventListener("change", preferenceChanged);
      rail.removeEventListener("pointerdown", tap);
      for (const event of transitions) rail.removeEventListener(event, cssTravel);
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", restored);
      renderer?.dispose(true);
    };
  }, []);
  return <canvas ref={ref} aria-hidden="true" className="waterline-canvas" />;
}
