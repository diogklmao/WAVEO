import Image from "next/image";
import Link from "next/link";
import { IconArrowRight, IconClock, IconCompass, IconMapPin, IconTide, IconWave, IconWind } from "@/components/icons";
import FlipCard from "@/components/ui/FlipCard";
import { FavouriteButton } from "./FavouriteButton";
import { formatDirectionShort, formatKmh, formatMeters, formatScore, formatSeconds, scoreBandHint, scoreBandLabel, scoreColor, tideStageLabel } from "@/lib/format";
import { spotPhotos } from "@/lib/spot-media";
import { formatPortugalTime } from "@/lib/time";
import type { SpotSummary } from "@/lib/types";
import "./spot-flip-card.css";

export function SpotFlipCard({ summary }: { summary: SpotSummary }) {
  const { spot, score, current, bestWindow, tide, source } = summary;
  const photo = spotPhotos[spot.slug];
  const href = `/spots/${spot.slug}`;
  const location = spot.locality ? `${spot.locality} · ${spot.municipality}` :
    spot.municipality === spot.name ? spot.region : `${spot.municipality} · ${spot.region}`;
  const status = [
    source.mode === "demo" ? "Demonstração" : source.mode === "parcial" ? "Dados parciais" : null,
    source.stale ? "Em cache" : null,
    `Atualizado às ${formatPortugalTime(source.fetchedAtEpochMs)}`,
  ].filter(Boolean).join(" · ");
  const readings = [
    { Icon: IconWave, label: "Ondas", value: formatMeters(current?.waveHeight) },
    { Icon: IconClock, label: "Período", value: formatSeconds(current?.swellPeriod ?? current?.wavePeriod) },
    { Icon: IconCompass, label: "Swell", value: formatMeters(current?.swellHeight), direction: current?.swellDirection },
    { Icon: IconWind, label: "Vento", value: formatKmh(current?.windSpeed), direction: current?.windDirection },
  ];
  // A fotografia panorâmica de Espinho tem apenas 192 px de altura na resolução original.
  const imageProps = {
    src: `/img/spots/${spot.slug}.webp`, fill: true, draggable: false,
    sizes: "(max-width: 680px) 94vw, (max-width: 1080px) 46vw, 32vw",
    unoptimized: spot.slug === "espinho",
  };
  return (
    <article aria-label={spot.name} className="surf-print">
      <FlipCard label={spot.name} hoverScale={1.015} front={<div className="surf-print__front">
        <div className="surf-print__photo">
          {photo && <Image {...imageProps} alt={photo.alt} />}
          <FavouriteButton slug={spot.slug} spotName={spot.name} className="surf-print__save" />
        </div>
        <div className="surf-print__paper">
          <p className="surf-print__location"><IconMapPin size={14} />{location}</p>
          <h3><Link href={href} prefetch={false}>{spot.name}</Link></h3>
          <dl className="surf-print__numbers">
            <div><dt>Surf Score</dt><dd>{score.band === "indisponivel" ? "—" : formatScore(score.value)}<small>/10</small></dd></div>
            <div><dt>Ondas</dt><dd>{formatMeters(current?.waveHeight)}</dd></div>
          </dl>
          <div className="surf-print__foot">
            <span className="surf-print__band"><i aria-hidden="true" style={{ backgroundColor: score.band === "indisponivel" ? "currentColor" : scoreColor(score.value) }} />{scoreBandLabel(score.band)}</span>
            <small>{status}</small>
          </div>
        </div>
      </div>} back={<div className="surf-print__back">
        {photo && <Image {...imageProps} alt="" />}
        <div className="surf-print__back-content">
          <div className="surf-print__back-heading"><p>{status}</p><h3>{spot.name}</h3></div>
          <dl className="surf-print__readings glass glass-panel">
            {readings.map(({ Icon, label, value, direction }) => <div key={label}>
              <dt><Icon size={15} />{label}</dt>
              <dd>{value}{direction != null && <small> de {formatDirectionShort(direction)}</small>}</dd>
            </div>)}
            <div><dt><IconTide size={15} />Maré</dt><dd>{tide.available
              ? [formatMeters(tide.height), tide.stage && tideStageLabel(tide.stage)].filter(Boolean).join(" · ")
              : "Indisponível"}</dd></div>
            <div><dt><IconClock size={15} />Melhor janela</dt><dd>{bestWindow?.headline ?? "Sem janela"}</dd></div>
          </dl>
          <p className="surf-print__summary">
            {scoreBandHint(score.band)} {score.biggestLimiter && <>Fator limitante · {score.biggestLimiter.toLocaleLowerCase("pt-PT")}.</>}
          </p>
          <div className="surf-print__open"><Link className="atlas-button" href={href} prefetch={false}>Previsão completa <IconArrowRight size={16} /></Link></div>
        </div>
      </div>} />
    </article>
  );
}
