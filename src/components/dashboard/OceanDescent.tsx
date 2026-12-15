import type { ReactNode } from "react";
import "./ocean-descent.css";

type Zone = "dive" | "depths" | "reef" | "seabed";

/** Só decoração. A imagem documental da praia pertence ao SpotHero. */
export function OceanBackdrop({ zone }: { zone: Zone }) {
  const base = `/img/ocean/${zone}`;

  return (
    <picture className={`ocean-water ocean-water--${zone}`}>
      <source media="(max-width: 700px)" srcSet={`${base}-small.webp`} />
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
    <div className={`ocean-band ocean-band--${zone}`}>
      <OceanBackdrop zone={zone} />
      {children}
    </div>
  );
}
