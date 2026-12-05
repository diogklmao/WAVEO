/**
 * WAVEO — faixa da melhor janela.
 *
 * A segunda pergunta do produto ("qual é a melhor altura?") merece resposta
 * antes de qualquer gráfico: uma faixa impossível de falhar com o período
 * recomendado, a pontuação média e o dia. Quando não há janela, diz-se
 * porquê em vez de se esconder a secção.
 */

import { IconClock, IconTrophy } from "@/components/icons";
import { ScoreBadge, cx } from "@/components/ui/Surface";
import { formatScore } from "@/lib/format";
import type { SurfWindow } from "@/lib/types";

export function BestWindowBanner({ bestWindow }: { bestWindow: SurfWindow | null }) {
  if (!bestWindow) {
    return (
      <div className="surface flex items-center gap-3 p-4 sm:p-5">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/10 text-white/60">
          <IconClock size={18} />
        </span>
        <div className="min-w-0">
          <p className="label-eyebrow">Melhor janela</p>
          <p className="mt-1 text-sm font-medium text-white/90">
            Sem janela recomendada nas próximas horas.
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-white/60">
            Nenhum troço contínuo atinge a pontuação mínima exigida — a faixa
            hora a hora abaixo mostra o detalhe.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cx(
        "surface surface-accent flex flex-wrap items-center gap-x-6 gap-y-4 p-4 sm:p-5",
      )}
    >
      <span className="icon-tile size-11 shrink-0 !rounded-2xl shadow-[0_0_24px_-6px_rgba(103,232,249,0.5)]">
        <IconTrophy size={20} />
      </span>

      <div className="min-w-0 flex-1 basis-48">
        <p className="label-eyebrow">Melhor janela para surfar</p>
        <p className="font-display mt-1 text-xl font-bold tracking-tight text-white sm:text-2xl">
          {bestWindow.headline}
        </p>
        <p className="mt-1 text-xs leading-relaxed text-white/70">
          {bestWindow.hours} {bestWindow.hours === 1 ? "hora seguida" : "horas seguidas"}{" "}
          com média de {formatScore(bestWindow.averageScore)}/10 e pico de{" "}
          {formatScore(bestWindow.peakScore)}/10
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-3">
        <span className="metric-hero text-4xl sm:text-5xl">
          {formatScore(bestWindow.averageScore)}
        </span>
        <ScoreBadge
          score={bestWindow.averageScore}
          band={bestWindow.band}
          showValue={false}
        />
      </div>
    </div>
  );
}
