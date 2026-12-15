/**
 * WAVEO — painel de maré.
 *
 * A maré é o dado que os fornecedores de ondas não dão de forma fiável, por
 * isso este painel foi escrito para o caso de falha: quando não há dados,
 * di-lo com todas as letras e explica porquê, em vez de mostrar uma curva
 * estimada que pareceria tão credível como as verdadeiras.
 */

import { IconArrowDown, IconArrowUp, IconTide } from "@/components/icons";
import { Chip, cx } from "@/components/ui/Surface";
import { CountUp } from "@/components/ui/CountUp";
import { tideStageLabel, tideExtremeLabel, formatDecimal } from "@/lib/format";
import { formatPortugalTime } from "@/lib/time";
import type { TideExtreme, TideState } from "@/lib/types";

export function TidePanel({
  tide,
  extremes,
  className,
}: {
  tide: TideState;
  extremes: TideExtreme[];
  className?: string;
}) {
  if (!tide.available) {
    return (
      <div className={cx("flex flex-col gap-3", className)}>
        <div className="flex items-center gap-2">
          <span className="text-white/50">
            <IconTide size={17} />
          </span>
          <h3 className="font-display text-sm font-semibold text-white">
            Maré indisponível
          </h3>
        </div>
        <p className="rounded-xl border border-white/15 bg-white/8 px-3 py-2.5 text-xs leading-relaxed text-white/70">
          {tide.reason ??
            "O fornecedor de dados não devolveu informação de nível do mar para este ponto."}{" "}
          O fator maré é excluído da pontuação e o seu peso é redistribuído pelos
          restantes fatores. Não é interpretado como maré desfavorável.
        </p>
      </div>
    );
  }

  const level = tide.normalizedLevel;
  const stage = tide.stage;

  return (
    <div className={cx("flex flex-col gap-4", className)}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="label-eyebrow">Maré agora</p>
          <p className="metric-hero mt-1 text-3xl">
            <CountUp to={tide.height} format="meters" />
          </p>
          <p className="mt-0.5 text-xs text-white/65">
            {stage === null ? "Estágio indeterminado" : `Maré ${tideStageLabel(stage)}`}
          </p>
        </div>

        {/* Escala vertical: maré baixa em baixo, maré alta em cima. */}
        {level !== null ? (
          <div className="flex items-center gap-2">
            <div className="relative h-24 w-3 overflow-hidden rounded-full border border-white/20 bg-white/10">
              <div
                className="absolute inset-x-0 bottom-0 rounded-full"
                style={{
                  height: `${Math.round(Math.min(1, Math.max(0, level)) * 100)}%`,
                  background:
                    "linear-gradient(180deg, rgba(47,178,201,0.95), rgba(20,144,122,0.75))",
                }}
              />
              <div
                className="absolute inset-x-[-3px] h-0.5 bg-white shadow-sm"
                style={{ bottom: `${Math.round(Math.min(1, Math.max(0, level)) * 100)}%` }}
              />
            </div>
            <div className="flex h-24 flex-col justify-between text-[0.5625rem] tracking-wide text-white/55 uppercase">
              <span>alta</span>
              <span>baixa</span>
            </div>
          </div>
        ) : null}
      </div>

      <dl className="grid gap-2.5 sm:grid-cols-2">
        <ExtremeReading
          label="Próxima maré alta"
          extreme={tide.nextHigh}
          direction="up"
        />
        <ExtremeReading
          label="Próxima maré baixa"
          extreme={tide.nextLow}
          direction="down"
        />
      </dl>

      {tide.range ? (
        <p className="text-[0.6875rem] leading-relaxed text-white/55">
          Amplitude observada na série disponível: {formatDecimal(tide.range.min)} m
          a {formatDecimal(tide.range.max)} m ({formatDecimal(tide.range.max - tide.range.min)} m).
          {extremes.length > 0
            ? ` ${extremes.length} extremos identificados no período.`
            : ""}
        </p>
      ) : null}

      <p className="rounded-xl border border-white/12 bg-white/8 px-3 py-2 text-[0.6875rem] leading-relaxed text-white/60">
        As horas de maré alta e maré baixa são derivadas da série de nível do mar do
        fornecedor, com deteção de extremos locais. Não provêm de um modelo
        astronómico dedicado e não devem ser usadas para navegação.
      </p>
    </div>
  );
}

function ExtremeReading({
  label,
  extreme,
  direction,
}: {
  label: string;
  extreme: TideExtreme | null;
  direction: "up" | "down";
}) {
  if (!extreme) {
    return (
    <div className="rounded-[var(--radius-tile)] border border-white/12 bg-white/8 p-3">
      <dt className="text-[0.625rem] font-semibold tracking-[0.1em] text-white/55 uppercase">
        {label}
      </dt>
      <dd className="mt-1.5 text-sm text-white/50">—</dd>
      <dd className="text-[0.6875rem] text-white/55">
        Fora do período de previsão disponível
      </dd>
    </div>
    );
  }

  return (
    <div className="rounded-[var(--radius-tile)] border border-white/12 bg-white/8 p-3">
      <dt className="flex items-center gap-1.5 text-[0.625rem] font-semibold tracking-[0.1em] text-white/55 uppercase">
        {direction === "up" ? (
          <IconArrowUp size={12} className="text-cyan-200" />
        ) : (
          <IconArrowDown size={12} className="text-white/50" />
        )}
        {label}
      </dt>
      <dd className="font-display mt-1.5 text-lg font-semibold text-white tabular-nums">
        {formatPortugalTime(extreme.epochMs)}
      </dd>
      <dd className="mt-0.5 flex items-center gap-2 text-xs text-white/70">
        <span className="font-mono tabular-nums">{formatDecimal(extreme.height)} m</span>
        <Chip variant={direction === "up" ? "tide" : "default"}>
          {tideExtremeLabel(extreme.type)}
        </Chip>
      </dd>
    </div>
  );
}
