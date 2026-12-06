"use client";

import { useEffect, useRef } from "react";
import Link, { useLinkStatus } from "next/link";
import { useRouter } from "next/navigation";
import { cx } from "@/components/ui/Surface";
import { formatScore } from "@/lib/format";
import type { ScoreBand, SurfSpot } from "@/lib/types";

function SpotName({ name }: { name: string }) {
  const { pending } = useLinkStatus();
  return <span aria-busy={pending}>{name}</span>;
}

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
  useEffect(() => {
    const list = rail.current;
    const link = list?.querySelector<HTMLElement>("[aria-current]");
    if (!list || !link || list.scrollWidth <= list.clientWidth) return;
    const delta = link.getBoundingClientRect().left - list.getBoundingClientRect().left;
    if (delta < 0 || delta + link.offsetWidth > list.clientWidth) {
      list.scrollLeft += delta - (list.clientWidth - link.offsetWidth) / 2;
    }
  }, [activeSlug]);

  return (
    <nav aria-label="Escolher spot" className={cx("station-selector", className)}>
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
    </nav>
  );
}
