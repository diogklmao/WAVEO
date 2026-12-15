"use client";

import { useLayoutEffect, useRef } from "react";
import Link, { useLinkStatus } from "next/link";
import { useRouter } from "next/navigation";
import { GradualBlur } from "@/components/ui/GradualBlur";
import { cx } from "@/components/ui/Surface";
import { preloadSpotPhoto } from "@/components/ui/MorphSlider";
import { formatScore } from "@/lib/format";
import type { ScoreBand, SurfSpot } from "@/lib/types";

function SpotName({ name }: { name: string }) {
  const { pending } = useLinkStatus();
  return <span aria-busy={pending}>{name}</span>;
}

// App Router can replace a [slug] segment in the same commit. Hand the visible
// transform to its successor, including a transition interrupted midway.
let handoff: { mode: string; time: number; width: number; transform: string; scroll: number } | null = null;

export function SpotTabs({
  spots, activeSlug, linkMode = "path", scores, className,
}: {
  spots: readonly Pick<SurfSpot, "id" | "slug" | "name">[];
  activeSlug: string;
  linkMode?: "query" | "path";
  scores?: Record<string, { value: number; band: ScoreBand }>;
  className?: string;
}) {
  const router = useRouter();
  const rail = useRef<HTMLUListElement>(null);
  useLayoutEffect(() => {
    const list = rail.current;
    const link = list?.querySelector<HTMLAnchorElement>("a[aria-current]");
    if (!list || !link) return;
    const previous = handoff;
    handoff = null;
    if (previous && previous.mode === linkMode && previous.width === list.clientWidth &&
        performance.now() - previous.time < 100 && previous.transform !== "none") {
      list.scrollLeft = previous.scroll;
      list.style.setProperty("--station-position", previous.transform);
      list.dataset.indicator = "ready";
      // Commit the starting transform before applying the next destination.
      getComputedStyle(list, "::before").getPropertyValue("transform");
    }
    function measure(resized = false) {
      if (!list || !link) return;
      const box = link.getBoundingClientRect();
      const bounds = list.getBoundingClientRect();
      const left = box.left - bounds.left + list.scrollLeft;
      const top = box.top - bounds.top + list.scrollTop;
      list.style.setProperty("--station-radius", `${(50 * box.height) / Math.max(1, box.width)}px`);
      const position = `translate(${left}px, ${top}px) scale(${box.width / 100}, ${box.height / 44})`;
      if (resized && position !== list.style.getPropertyValue("--station-position")) {
        // A responsive row can wrap. Snap to its new layout without crossing other rows.
        list.dataset.reflow = "";
      }
      list.style.setProperty("--station-position", position);
      list.dataset.indicator = "ready";
      if (list.hasAttribute("data-reflow")) {
        getComputedStyle(list, "::before").getPropertyValue("transform");
        list.removeAttribute("data-reflow");
      }
      if (box.left < bounds.left || box.right > bounds.right) {
        list.scrollLeft = left - (list.clientWidth - box.width) / 2;
      }
    }
    measure();
    const observer = new ResizeObserver(() => measure(true));
    observer.observe(list);
    for (const item of list.children) observer.observe(item);
    return () => {
      observer.disconnect();
      handoff = { mode: linkMode, time: performance.now(), width: list.clientWidth,
        transform: getComputedStyle(list, "::before").transform, scroll: list.scrollLeft };
    };
  }, [activeSlug, linkMode]);

  return (
    <nav aria-label="Escolher spot" className={cx("station-selector", className)}>
      <GradualBlur />
      <ul ref={rail}>
        {spots.map((spot) => {
          const score = scores?.[spot.slug];
          const available = score && score.band !== "indisponivel";
          const href = linkMode === "query" ? `/?spot=${spot.slug}` : `/spots/${spot.slug}`;
          function warm() {
            if (spot.slug !== activeSlug && process.env.NODE_ENV === "production") router.prefetch(href);
          }
          return (
            <li key={spot.id}>
              <Link
                href={href}
                onMouseEnter={warm}
                onFocus={warm}
                onNavigate={() => {
                  if (linkMode === "query" && spot.slug !== activeSlug) preloadSpotPhoto(spot.slug);
                }}
                aria-current={spot.slug === activeSlug ? "page" : undefined}
              >
                <SpotName name={spot.name} />
                <span className="station-score">
                  <span className="sr-only">Pontuação de surf </span>
                  {available ? formatScore(score.value) : "—"}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      <GradualBlur />
    </nav>
  );
}
