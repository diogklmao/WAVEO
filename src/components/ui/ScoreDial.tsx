/**
 * WAVEO — mostrador de pontuação.
 *
 * Anel SVG que comunica, num relance, a qualidade das condições. A cor vem da
 * mesma função que colore o mapa e as barras, pelo que a escala é consistente
 * em toda a aplicação.
 */

import { IconWave } from "@/components/icons";
import { CountUp } from "./CountUp";
import { formatScore, scoreBandHint, scoreBandLabel, scoreColor } from "@/lib/format";
import type { ScoreBand } from "@/lib/types";

export function ScoreDial({
  score,
  band,
  size = 156,
  thickness = 11,
  confidence,
  showLabel = true,
}: {
  score: number;
  band: ScoreBand;
  size?: number;
  thickness?: number;
  /** Fração 0–1 do peso com dados disponíveis. */
  confidence?: number;
  showLabel?: boolean;
}) {
  const unavailable = band === "indisponivel";
  const radius = (size - thickness) / 2;
  const circumference = 2 * Math.PI * radius;
  const fraction = unavailable ? 0 : Math.min(1, Math.max(0, score / 10));
  const dashOffset = circumference * (1 - fraction);
  const colour = scoreColor(unavailable ? null : score);
  const centre = size / 2;
  // Identificador determinístico: valores iguais partilham o mesmo gradiente,
  // o que permite manter este componente sem estado e utilizável no servidor.
  const gradientId = `waveo-score-${Math.round((unavailable ? 0 : score) * 10)}`;

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative" style={{ width: size, height: size }}>
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          role="img"
          aria-label={
            unavailable
              ? "Pontuação indisponível por falta de dados"
              : `Pontuação de surf ${formatScore(score)} em 10 — ${scoreBandLabel(band)}`
          }
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#67e8f9" />
              <stop offset="100%" stopColor={colour} />
            </linearGradient>
          </defs>

          {/* Pista de fundo */}
          <circle
            cx={centre}
            cy={centre}
            r={radius}
            fill="none"
            stroke="rgba(255, 255, 255, 0.14)"
            strokeWidth={thickness}
          />

          {/* Arco da pontuação, começando no topo, com varredura ao montar */}
          <circle
            cx={centre}
            cy={centre}
            r={radius}
            fill="none"
            stroke={unavailable ? "rgba(148, 163, 184, 0.55)" : `url(#${gradientId})`}
            strokeWidth={thickness}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={unavailable ? circumference : dashOffset}
            transform={`rotate(-90 ${centre} ${centre})`}
            className={unavailable ? undefined : "dial-sweep"}
            style={
              unavailable
                ? { strokeDasharray: `${thickness * 1.6} ${thickness * 2.2}` }
                : {
                    ["--dial-from" as string]: circumference,
                    ["--dial-to" as string]: dashOffset,
                  }
            }
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span
            className="font-display leading-none font-semibold tracking-tight tabular-nums"
            style={{
              fontSize: size * 0.27,
              color: unavailable ? "var(--lavender)" : "var(--score-text, #ffffff)",
              textShadow: unavailable ? undefined : "var(--score-shadow, 0 2px 22px rgba(103, 232, 249, 0.35))",
            }}
          >
            {unavailable ? "—" : <CountUp to={score} format="score" />}
          </span>
          <span className="mt-1 text-[0.6875rem] font-semibold tracking-[0.14em] text-white/60 uppercase">
            {unavailable ? "sem dados" : "de 10"}
          </span>
        </div>
      </div>

      {showLabel ? (
        <div className="flex flex-col items-center gap-1.5 text-center">
          <p
            className="flex items-center gap-1.5 font-display text-xl font-semibold tracking-tight text-white"
          >
            <span style={{ color: unavailable ? "rgba(255,255,255,0.5)" : colour }}>
              <IconWave size={18} />
            </span>
            {scoreBandLabel(band)}
          </p>
          <p className="max-w-[22rem] text-xs leading-relaxed text-white/70">
            {scoreBandHint(band)}
          </p>
        </div>
      ) : null}

      {confidence !== undefined ? <ConfidenceMeter confidence={confidence} /> : null}
    </div>
  );
}

/**
 * Medidor de confiança. É deliberadamente distinto do mostrador de pontuação:
 * comunica quanto sabemos, não quão boas estão as condições.
 */
export function ConfidenceMeter({ confidence }: { confidence: number }) {
  const pct = Math.round(Math.min(1, Math.max(0, confidence)) * 100);
  const tone =
    pct >= 80 ? "text-emerald-300" : pct >= 55 ? "text-lime-300" : "text-amber-300";

  return (
    <div className="w-full">
      <div className="flex items-center justify-between text-[0.6875rem] font-semibold tracking-wide uppercase">
        <span className="text-white/55">Cobertura da pontuação</span>
        <span className={`tabular-nums ${tone}`}>{pct}%</span>
      </div>
      <div
        className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/10"
        role="meter"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Proporção do peso da pontuação com dados disponíveis"
      >
        <div
          className="h-full rounded-full transition-[width] duration-500"
          style={{
            width: `${pct}%`,
            background: "linear-gradient(90deg, #2fb2c9, #14907a)",
          }}
        />
      </div>
      <p className="mt-1 text-[0.6875rem] leading-snug text-white/55">
        Peso dos fatores com dados disponíveis nesta hora.
      </p>
    </div>
  );
}
