import { AnimatedContent } from "@/components/ui/AnimatedContent";
import type { ReactNode } from "react";
import "./ocean-compact.css";
import "./ocean-descent.css";
import "./ocean-glass.css";

type Zone = "dive" | "depths" | "reef" | "seabed";

/** Só decoração. A imagem documental da praia pertence ao SpotHero. */
export function OceanBackdrop({ zone }: { zone: Zone }) {
  const base = `/img/ocean/${zone}`;

  return (
    <picture className={`ocean-water ocean-water--${zone}`}>
      <source type="image/avif" media="(max-width: 700px)" srcSet={`${base}-small.avif`} />
      <source type="image/avif" media="(max-width: 1120px) and (max-resolution: 1.25dppx)" srcSet={`${base}-medium.avif`} />
      <source type="image/avif" srcSet={`${base}.avif`} />
      <source media="(max-width: 700px)" srcSet={`${base}-small.webp`} />
      <source media="(max-width: 1120px) and (max-resolution: 1.25dppx)" srcSet={`${base}-medium.webp`} />
      <img src={`${base}.webp`} alt="" loading="lazy" decoding="async" fetchPriority="low" />
    </picture>
  );
}

/** Cada transição acompanha o conteúdo, incluindo avisos e painéis expansíveis. */
export function OceanBand({
  zone,
  enabled,
  children,
}: {
  zone: Exclude<Zone, "seabed">;
  enabled: boolean;
  children: ReactNode;
}) {
  if (!enabled) return children;

  return (
    <AnimatedContent className={`ocean-band ocean-band--${zone}`}>
      <OceanBackdrop zone={zone} />
      {children}
    </AnimatedContent>
  );
}
