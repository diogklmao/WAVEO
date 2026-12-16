import { useId, type CSSProperties, type ReactNode } from "react";
import "./glass-surface.css";

// React Bits GlassSurface · David Haz · /licenses/react-bits-flip-card.md
const edgeMap = "data:image/svg+xml," + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="48" viewBox="0 0 480 48" preserveAspectRatio="none">
    <defs>
      <linearGradient id="x"><stop stop-color="red"/><stop offset="1" stop-color="black"/></linearGradient>
      <linearGradient id="y" x2="0" y2="1"><stop stop-color="black"/><stop offset="1" stop-color="blue"/></linearGradient>
      <filter id="soft"><feGaussianBlur stdDeviation="2"/></filter>
    </defs>
    <rect width="480" height="48" fill="url(#x)"/>
    <rect width="480" height="48" fill="url(#y)" style="mix-blend-mode:screen"/>
    <rect x="5" y="4" width="470" height="40" rx="8" fill="#808080" filter="url(#soft)"/>
  </svg>`,
);

export function GlassEdge({ id }: { id: string }) {
  return (
    <svg width="0" height="0" className="absolute pointer-events-none" aria-hidden="true">
      <defs>
        <filter id={id} x="0%" y="0%" width="100%" height="100%" colorInterpolationFilters="sRGB">
          <feImage href={edgeMap} width="100%" height="100%" preserveAspectRatio="none" result="map" />
          <feDisplacementMap in="SourceGraphic" in2="map" scale="6" xChannelSelector="R" yChannelSelector="B" />
        </filter>
      </defs>
    </svg>
  );
}

export function GlassSurface({ className, children }: { className: string; children: ReactNode }) {
  const id = useId();
  return (
    <div className={"glass optical-surface " + className} style={{ "--edge-filter": `url("#${id}")` } as CSSProperties}>
      <GlassEdge id={id} />
      {children}
    </div>
  );
}
