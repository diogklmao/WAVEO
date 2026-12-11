import Image from "next/image";
import Link from "next/link";
import { MiniSparkline } from "@/components/charts/MiniSparkline";
import { IconArrowRight, IconThermometer } from "@/components/icons";
import { FavouriteButton } from "@/components/spots/FavouriteButton";
import { ScoreBadge } from "@/components/ui/Surface";
import {
  formatCelsius, formatDirectionShort, formatKmh, formatMeters,
  formatScore, formatSeconds, scoreBandLabel,
} from "@/lib/format";
import { spotPhotos } from "@/lib/spot-media";
import { formatPortugalTime } from "@/lib/time";
import type { SpotSummary } from "@/lib/types";

export function SpotCard({ summary, showFavourite = true }: {
  summary: SpotSummary;
  nowEpochMs: number;
  showFavourite?: boolean;
}) {
  const { spot, current, score, bestWindow, daily, source } = summary;
  const direction = current?.windDirection;
  const readings = [
    { label: "Ondulação", value: formatMeters(current?.waveHeight), detail: formatSeconds(current?.swellPeriod ?? current?.wavePeriod) },
    { label: "Vento", value: formatKmh(current?.windSpeed), detail: direction != null ? `de ${formatDirectionShort(direction)}` : "direção indisponível" },
    { label: "Água", value: formatCelsius(current?.seaSurfaceTemperature), detail: current?.airTemperature != null ? `ar ${formatCelsius(current.airTemperature)}` : "ar indisponível" },
    { label: "Melhor janela", value: bestWindow?.headline ?? "Sem janela", detail: bestWindow ? `média de ${formatScore(bestWindow.averageScore)}/10` : undefined },
  ];
  return (
    <article className="atlas-row">
      <div className="atlas-row-location">
        {spotPhotos[spot.slug] && <Image src={`/img/spots/${spot.slug}.webp`} alt="" width={100} height={100} sizes="65px" className="atlas-thumb" />}
        <div>
          <p>{spot.locality && `${spot.locality} · `}{spot.municipality !== spot.name && `${spot.municipality} · `}{spot.region}</p>
          <h3><Link className="atlas-row-link" href={`/spots/${spot.slug}`}>{spot.name}<span className="sr-only"> — ver previsão</span></Link></h3>
        </div>
      </div>
      <div className="atlas-row-score">
        <ScoreBadge score={score.value} band={score.band} />
        <small>{score.band === "indisponivel" ? "Sem dados suficientes" : scoreBandLabel(score.band)}</small>
      </div>
      <dl className="atlas-readings">
        {readings.map(({ label, value, detail }) => (
          <div key={label}><dt>{label}</dt><dd>{value}{detail && <small>{detail}</small>}</dd></div>
        ))}
      </dl>
      <div className="atlas-row-trend">
        <MiniSparkline values={daily.map((day) => day.scorePeak)} width={84} height={26} color="var(--foam)" ariaLabel={`Pico diário da pontuação em ${spot.name} nos próximos dias`} />
        <small>Pico diário</small>
      </div>
      <div className="atlas-row-actions">
        {showFavourite && <FavouriteButton slug={spot.slug} spotName={spot.name} />}
        <IconArrowRight size={17} />
      </div>
      <p className="atlas-row-source">{source.mode === "demo" ? "Dados de demonstração" : source.stale ? "Dados em cache" : `Atualizado às ${formatPortugalTime(source.fetchedAtEpochMs)}`}</p>
    </article>
  );
}

export function TemperatureRangeReading({ min, max }: { min: number | null; max: number | null }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-sm text-mist-200">
      <IconThermometer size={15} className="text-white/50" />
      <span className="font-mono tabular-nums">{formatCelsius(min)} / {formatCelsius(max)}</span>
    </span>
  );
}
