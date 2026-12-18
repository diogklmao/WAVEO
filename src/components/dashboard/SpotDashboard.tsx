import { AnimatedContent } from "@/components/ui/AnimatedContent";
import "./forecast.css";
import { ChartSelector } from "@/components/charts/ChartSelector";
import Link from "next/link";
import { HourlyStrip } from "@/components/charts/HourlyStrip";
import { PeriodChart, TideChart, WaveHeightChart, WindChart, timelineFor } from "@/components/charts/MarineCharts";
import { CurrentConditions } from "@/components/dashboard/CurrentConditions";
import { OceanLight } from "@/components/dashboard/OceanLight";
import { GlassEdge } from "@/components/ui/GlassSurface";
import { OceanBand } from "@/components/dashboard/OceanDescent";
import { MetricPills } from "@/components/dashboard/MetricPills";
import { DailyForecast } from "@/components/dashboard/DailyForecast";
import { FactorBreakdown, ScoreHighlights } from "@/components/dashboard/FactorBreakdown";
import { TidePanel } from "@/components/dashboard/TidePanel";
import { IconAlert, IconArrowRight, IconMap, IconWave } from "@/components/icons";
import { DataStatusBanner, MethodologyNotice } from "@/components/layout/DataStatusBanner";
import { SpotHero } from "@/components/dashboard/SpotHero";
import { SpotTabs } from "@/components/layout/SpotTabs";
import { ConfidenceMeter, ScoreDial } from "@/components/ui/ScoreDial";
import { SpecularButton } from "@/components/ui/SpecularButton";
import { ScoreBadge, SectionHeader, Surface, cx } from "@/components/ui/Surface";
import {
  bottomLabel,
  breakTypeLabel,
  formatMeters,
  formatMeterRange,
  surferLevelLabel,
} from "@/lib/format";
import { relativeDayLabel } from "@/lib/time";
import type { getDashboardPeers } from "@/lib/forecast";
import type { SpotForecast, SurfSpot } from "@/lib/types";

export function SpotDashboard({
  forecast,
  nowEpochMs,
  allSummaries,
  spots,
  linkMode = "query",
  showComparison = false,
  oceanDescent = false,
}: {
  forecast: SpotForecast;
  nowEpochMs: number;
  allSummaries: Awaited<ReturnType<typeof getDashboardPeers>>;
  spots: readonly SurfSpot[];
  /** Mantém o seletor dentro do URL em que o utilizador está. */
  linkMode?: "query" | "path";
  showComparison?: boolean;
  oceanDescent?: boolean;
}) {
  const { spot, current, score, tide, tideExtremes, bestWindow, daily, hours, scored, source } =
    forecast;
  const { characteristics } = spot;

  // Quando há uma pontuação parcial, o hero já identifica os fatores em falta.
  // Os avisos que não ficam explícitos junto ao score precedem sempre o boletim.
  const partialScore = score.band !== "indisponivel" && score.confidence < 1;
  const needsWarning = source.mode === "demo" || source.stale ||
    (!partialScore && (source.mode === "parcial" || source.unavailable.length > 0));
  const scoresBySlug = Object.fromEntries(
    allSummaries.map((summary) => [
      summary.spot.slug,
      { value: summary.score.value, band: summary.score.band },
    ]),
  );

  return (
    <div className="coast-dashboard" data-descent={oceanDescent || undefined}>
      {oceanDescent && <OceanLight />}
      {needsWarning && <DataStatusBanner source={source} className="ocean-warning" />}
      <SpotTabs spots={spots.map(({ id, slug, name }) => ({ id, slug, name }))} activeSlug={spot.slug} linkMode={linkMode} scores={scoresBySlug} />
      <SpotHero spot={spot} nowEpochMs={nowEpochMs} score={score} bestWindow={bestWindow} demo={source.mode === "demo"} />
      <MetricPills current={current} tide={tide} />

      <OceanBand zone="dive" enabled={oceanDescent}>
        {!needsWarning && <DataStatusBanner source={source} />}

        <Surface glass="panel" id="horas" className="p-4 sm:p-5">
          {oceanDescent && <GlassEdge id="ocean-rim" />}
          <SectionHeader
            title="Próximas 24 horas"
            className="mb-4"
          />
          <HourlyStrip scored={scored} nowEpochMs={nowEpochMs} maxHours={24} />
        </Surface>
      </OceanBand>

      <OceanBand zone="depths" enabled={oceanDescent}>
        <ChartSelector compact={oceanDescent} scale={source.mode === "demo" ? null : {
          epochs: timelineFor(hours),
          nowEpochMs,
          best: bestWindow && {
            startEpochMs: bestWindow.startEpochMs,
            endEpochMs: bestWindow.endEpochMs,
            headline: bestWindow.headline,
          },
          readings: scored.map(({ hour, score, tide }) => [
            hour.waveHeight, hour.swellPeriod ?? hour.wavePeriod, hour.swellHeight, hour.swellDirection,
            hour.windSpeed, hour.windDirection, tide.available ? tide.height : null, tide.stage,
            score.band === "indisponivel" ? null : score.value, hour.isDay,
          ]),
        }} panels={[
          {
            label: "Ondas",
            chart: <WaveHeightChart hours={hours} nowEpochMs={nowEpochMs} bestWindow={bestWindow} idealRange={characteristics.idealWaveHeight} />,
          },
          {
            label: "Período",
            chart: <PeriodChart hours={hours} nowEpochMs={nowEpochMs} idealRange={characteristics.idealPeriod} />,
          },
          {
            label: "Vento",
            chart: <WindChart hours={hours} nowEpochMs={nowEpochMs} windTolerance={characteristics.windTolerance} />,
          },
          {
            label: "Maré",
            chart: <TideChart hours={hours} nowEpochMs={nowEpochMs} extremes={tideExtremes} />,
          },
        ]} />

        <section aria-labelledby="agora" className="current-grid grid gap-4 xl:grid-cols-[24rem_minmax(0,1fr)]">
          <Surface glass="panel" accent className="flex flex-col items-center gap-4 p-4 sm:p-5">
            <h2 id="agora" className="flex items-center gap-2 self-start text-sm font-semibold text-white">
              <span className="icon-tile size-8">
                <IconWave size={15} />
              </span>
              Pontuação de Surf
            </h2>

            <ScoreDial score={score.value} band={score.band} size={oceanDescent ? 160 : 200} thickness={oceanDescent ? 11 : 14} />

            <div className="w-full border-t border-white/12 pt-4">
              <ConfidenceMeter confidence={score.confidence} />
            </div>
          </Surface>

          <Surface glass="panel" className="p-4 sm:p-5">
            <div className="mb-4">
              <h2 className="font-display mt-2 text-xl font-semibold tracking-tight text-white sm:text-2xl">
                Condições atuais
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-white/70">
                Hora atual em Portugal continental.
              </p>
            </div>
            <CurrentConditions compact={oceanDescent} spot={spot} current={current} />
          </Surface>
        </section>

        <details data-ocean="interactive" className="forecast-accordion">
          <summary>Como se calcula a pontuação</summary>
          <p className="mb-4 text-sm text-white/75">Pesos provisórios e contribuição de cada fator para a pontuação desta praia.</p>
          <div className="mb-6"><ScoreHighlights score={score} /></div>
          <FactorBreakdown score={score} />
        </details>

        <AnimatedContent className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
          <Surface glass="panel" className="p-4 sm:p-5">
            <SectionHeader title="Marés" className="mb-4" />
            <TidePanel tide={tide} extremes={tideExtremes} />
          </Surface>

          <Surface glass="panel" className="p-4 sm:p-5">
            <SectionHeader
              title="Resumo diário"
              className="mb-4"
            />
            <DailyForecast daily={daily} />
          </Surface>
        </AnimatedContent>
      </OceanBand>

      <OceanBand zone="reef" enabled={oceanDescent}>
        <Surface glass="panel" className="p-4 sm:p-5">
          <SectionHeader
            title={`Sobre ${spot.name}`}
            description={characteristics.summary}
            className="mb-4"
          />

          <p className="text-sm text-white/80">As características usadas na pontuação são estimativas sem validação no local.</p>
          {spot.access && (
            <section id="acesso" aria-labelledby="titulo-acesso" className="mt-4">
              <h3 id="titulo-acesso" className="font-semibold text-white">Restrições de acesso</h3>
              <p className="mt-1 text-sm text-white/85">{spot.access.notice}</p>
              <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-sm text-white/85">
                {spot.access.sources.map(({ label, url }) => (
                  <li key={url}><a href={url} className="underline underline-offset-4">{label}</a></li>
                ))}
              </ul>
            </section>
          )}
          <details className="spot-facts">
            <summary>Fundo, orientação e condições preferidas</summary>
          <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
            <Characteristic label="Tipo de rebentação" value={breakTypeLabel(characteristics.breakType)} />
            <Characteristic label="Fundo" value={bottomLabel(characteristics.bottom)} />
            <Characteristic
              label="Orientação da praia"
              value={`${Math.round(characteristics.beachOrientation)}° (para o mar)`}
            />
            <Characteristic
              label="Altura que comporta"
              value={formatMeterRange(
                characteristics.ridableWaveHeight.min,
                characteristics.ridableWaveHeight.max,
              )}
            />
            <Characteristic
              label="Altura preferida"
              value={formatMeterRange(
                characteristics.idealWaveHeight.min,
                characteristics.idealWaveHeight.max,
              )}
            />
            <Characteristic
              label="Período preferido"
              value={`${characteristics.idealPeriod.min}–${characteristics.idealPeriod.max} s (máx. útil ${characteristics.maxUsefulPeriod} s)`}
            />
            <Characteristic
              label="Janela de swell"
              value={`${characteristics.swellWindow.center}° ± ${characteristics.swellWindow.halfWidth}°`}
            />
            <Characteristic
              label="Tolerância ao vento"
              value={`${characteristics.windTolerance} km/h`}
            />
            <Characteristic
              label="Níveis aconselhados"
              value={characteristics.levels.map((level) => surferLevelLabel(level)).join(", ")}
            />
          </dl>
          </details>

          <div className="mt-5 grid min-w-0 gap-4 lg:grid-cols-[repeat(2,minmax(0,1fr))]">
            <div>
              <h3 className="text-[0.625rem] font-semibold tracking-[0.1em] text-white/55 uppercase">
                Notas de interpretação
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-white/75">{characteristics.notes}</p>
            </div>

            <div>
              <h3 className="text-[0.625rem] font-semibold tracking-[0.1em] text-white/55 uppercase">
                Perigos a ter em conta
              </h3>
              {characteristics.hazards.length > 0 ? (
                <ul className="mt-2 flex flex-col gap-1.5">
                  {characteristics.hazards.map((hazard) => (
                    <li key={hazard} className="flex items-start gap-2 text-sm text-white/75">
                      <span className="mt-0.5 shrink-0 text-amber-300">
                        <IconAlert size={14} />
                      </span>
                      {hazard}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-sm text-white/60">Nenhum perigo específico assinalado.</p>
              )}
            </div>
          </div>

          <p className="mt-6 border-t border-white/12 pt-4 text-xs leading-relaxed text-white/50">
            {spot.reference}
          </p>
        </Surface>

        <MethodologyNotice className="ocean-note" />

        {showComparison ? (
          <Surface glass="panel" className="p-4 sm:p-5">
            <SectionHeader
              eyebrow="Comparação"
              title="Onde está melhor agora"
              description="Pontuação atual nas outras praias."
              className="mb-4"
              action={
                <Link
                    href="/spots"
                    className="inline-flex min-h-8 items-center gap-1.5 rounded-lg text-sm font-medium text-tide-600 underline-offset-4 transition-colors hover:text-white hover:underline"
                  >
                  Ver todos
                  <IconArrowRight size={14} />
                </Link>
              }
            />

            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {allSummaries
                .filter((summary) => summary.spot.slug !== spot.slug)
                .map((summary) => (
                  <li key={summary.spot.id}>
                    <Link
                      data-ocean="subtle"
                      href={
                        linkMode === "query"
                          ? `/?spot=${summary.spot.slug}`
                          : `/spots/${summary.spot.slug}`
                      }
                      className={cx(
                        "surface-raised flex items-center justify-between gap-3 p-3.5 transition-colors",
                        "hover:border-cyan-300/40",
                      )}
                    >
                      <span className="min-w-0">
                        <span
                          className="block truncate text-sm font-semibold text-white"
                          title={summary.spot.name}
                        >
                          {summary.spot.name}
                        </span>
                        <span className="mt-0.5 block truncate text-xs text-white/55">
                          {formatMeters(summary.current?.waveHeight)} ·{" "}
                          {summary.bestWindow
                            ? relativeDayLabel(summary.bestWindow.startEpochMs, nowEpochMs)
                            : "Sem janela recomendada"}
                        </span>
                      </span>
                      <ScoreBadge score={summary.score.value} band={summary.score.band} />
                    </Link>
                  </li>
                ))}
            </ul>
          </Surface>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-4">
          <SpecularButton
            href="/mapa"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-medium text-white/85 backdrop-blur-md hover:border-cyan-300/50 hover:text-white"
          >
            <IconMap size={16} />
            Ver no mapa
          </SpecularButton>

        </div>
      </OceanBand>
    </div>
  );
}

function Characteristic({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[0.625rem] font-semibold tracking-[0.1em] text-white/55 uppercase">
        {label}
      </dt>
      <dd className="mt-1 text-sm text-white/90">{value}</dd>
    </div>
  );
}
