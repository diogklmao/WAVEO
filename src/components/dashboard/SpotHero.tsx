import { BestWindowBanner } from "./BestWindowBanner";
import { scoreBandLabel, scoreCoverageLabel } from "@/lib/format";
import { CountUp } from "@/components/ui/CountUp";
import { GradualBlur } from "@/components/ui/GradualBlur";
import { MorphSlider } from "@/components/ui/MorphSlider";
import { SplitText } from "@/components/ui/SplitText";
import { SpecularButton } from "@/components/ui/SpecularButton";
import Link from "next/link";
import { FavouriteButton } from "@/components/spots/FavouriteButton";
import { IconArrowRight } from "@/components/icons";
import { spotPhotos } from "@/lib/spot-media";
import { formatDayMonth, formatPortugalTime } from "@/lib/time";
import type { SurfSpot, SurfScore, SurfWindow } from "@/lib/types";

export function SpotHero({ spot, nowEpochMs, score, bestWindow, demo }: { spot: SurfSpot; nowEpochMs: number; score: SurfScore; bestWindow: SurfWindow | null; demo: boolean }) {
  const photo = spotPhotos[spot.slug];
  return (
    <section className="spot-cover" aria-labelledby="praia">
      <div className="spot-cover-copy">
        <p className="spot-edition">Boletim de surf <span>/</span> {formatDayMonth(nowEpochMs)} · {formatPortugalTime(nowEpochMs)}</p>
        <div className="spot-title-block" data-length={spot.name.length > 17 ? "long" : spot.name.length > 11 ? "medium" : "short"}>
          <p>{spot.locality && `${spot.locality} · `}{spot.municipality !== spot.name && `${spot.municipality} · `}{spot.region}</p>
          <SplitText text={spot.name} />
          <div data-ocean="panel" className="surf-decision">
            <div className="surf-now">
              <h2>Surf agora</h2>
              <p className="decision-score">
                {score.band === "indisponivel" ? "Sem dados" : (
                  <><strong><CountUp to={score.value} format="score" /></strong><small>/10</small></>
                )}
              </p>
              {score.band !== "indisponivel" && <p className="decision-caption">{scoreBandLabel(score.band)}</p>}
              <p className="decision-note" data-warning={demo || score.confidence < 1 || undefined}>
                {demo ? "Dados de demonstração" : scoreCoverageLabel(score)}
              </p>
            </div>
            <BestWindowBanner bestWindow={bestWindow} nowEpochMs={nowEpochMs} />
          </div>
          {spot.access && (
            <p className="spot-description mt-3">
              {spot.access.scoreNote} <a className="underline underline-offset-4" href="#acesso">Restrições de acesso</a>
            </p>
          )}
        </div>
        <div className="spot-cover-actions">
          <SpecularButton href="#horas">Previsão horária <IconArrowRight size={17} /></SpecularButton>
          <FavouriteButton slug={spot.slug} spotName={spot.name} as={SpecularButton} />
        </div>
      </div>
      {photo && (
        <figure className="spot-cover-photo" data-spot={spot.slug}>
          <MorphSlider slug={spot.slug} alt={photo.alt} />
          <GradualBlur />
          <figcaption className="spot-photo-caption">
            <span>{spot.lat.toFixed(4)}° N · {Math.abs(spot.lon).toFixed(4)}° O</span>
            <Link href="/sobre#fotografias" aria-label={`Créditos da fotografia de ${spot.name}`}>Foto de arquivo</Link>
          </figcaption>
        </figure>
      )}
    </section>
  );
}
