"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { spotMotion } from "./spot-motion";

// React Bits AnimatedContent · David Haz · /licenses/react-bits-flip-card.md
export function AnimatedContent({ children, className, as = "div" }: {
  children: ReactNode;
  className: string;
  as?: "div" | "ul";
}) {
  const group = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const root = group.current;
    const reduced = matchMedia("(prefers-reduced-motion: reduce), (update: slow)");
    if (!root || reduced.matches || !window.IntersectionObserver || !root.animate) return;

    const ocean = root.closest("[data-descent]");
    const playing = new Map<Element, Animation>();
    const observer = new IntersectionObserver(entries => {
      let order = 0;
      for (const { target, isIntersecting, boundingClientRect } of entries) {
        if (!isIntersecting) {
          playing.get(target)?.cancel();
          continue;
        }
        if (playing.has(target)) continue;
        if (document.hidden || boundingClientRect.top < innerHeight * .45 || target.matches(":focus-within")) {
          observer.unobserve(target);
          continue;
        }
        const animation = target.animate([
          { opacity: ocean ? .88 : .68, transform: `translateY(${ocean ? 7 : spotMotion.revealDistance}px)` },
          { opacity: 1, transform: "none" },
        ], {
          duration: ocean ? 320 : spotMotion.reveal,
          delay: Math.min(order++, 2) * (ocean ? 34 : spotMotion.revealStagger),
          easing: spotMotion.easeOut,
          fill: "backwards",
        });
        playing.set(target, animation);
        animation.onfinish = animation.oncancel = () => {
          playing.delete(target);
          observer.unobserve(target);
        };
      }
    });
    for (const child of root.children) {
      if (child.matches(".ocean-water, .ocean-band > .grid")) continue;
      observer.observe(child);
    }
    function stop() {
      observer.disconnect();
      for (const animation of playing.values()) animation.cancel();
      playing.clear();
      reduced.removeEventListener("change", stop);
    }
    reduced.addEventListener("change", stop);
    return stop;
  }, []);

  const Tag = as;
  return <Tag className={className} ref={(element: HTMLElement | null) => { group.current = element; }}>{children}</Tag>;
}
