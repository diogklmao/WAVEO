import { formatScore, scoreBandLabel } from "@/lib/format";
import { formatPortugalTimeShort, relativeDayLabel } from "@/lib/time";
import type { SurfWindow } from "@/lib/types";

export function BestWindowBanner({ bestWindow, nowEpochMs }: { bestWindow: SurfWindow | null; nowEpochMs: number }) {
  return (
    <section className="surf-window" aria-labelledby="janela">
      <h2 id="janela">Melhor janela de surf</h2>
      {bestWindow ? (
        <>
          <p className="window-time">{formatPortugalTimeShort(bestWindow.startEpochMs)}–{formatPortugalTimeShort(bestWindow.endEpochMs)}</p>
          <p className="decision-caption">{relativeDayLabel(bestWindow.startEpochMs, nowEpochMs)} · {bestWindow.hours} h</p>
          <p className="decision-note">{scoreBandLabel(bestWindow.band)} · média {formatScore(bestWindow.averageScore)} · pico {formatScore(bestWindow.peakScore)}</p>
        </>
      ) : (
        <>
          <p className="decision-caption">Sem janela recomendada</p>
          <p className="decision-note">A previsão disponível não indica um intervalo com luz do dia e condições adequadas.</p>
        </>
      )}
    </section>
  );
}
