/**
 * WAVEO — todos os spots.
 *
 * Responde à segunda pergunta do produto: qual das praias próximas está melhor
 * agora. A ordenação é por pontuação, e os spots sem dados vão para o fim — em
 * nenhum caso para o princípio, porque "não sabemos" não é "está mau".
 */

import type { Metadata } from "next";
import Link from "next/link";
import { IconArrowRight, IconClose, IconMap } from "@/components/icons";
import { DataStatusBanner } from "@/components/layout/DataStatusBanner";
import { AtlasPhoto } from "@/components/spots/AtlasPhoto";
import "@/components/spots/atlas.css";
import { SpotList } from "@/components/spots/SpotList";
import { SpotFlipCard } from "@/components/spots/SpotFlipCard";
import { getAllSpotSummaries } from "@/lib/forecast";
import { formatScore, scoreBandHint, scoreBandLabel } from "@/lib/format";
import { SPOTS, sortByScore } from "@/lib/spots";
import type { SpotSummary } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Spots",
  description:
    "As praias acompanhadas pela WAVEO, ordenadas pela pontuação de surf do momento. Pesquisa por praia, localidade ou região.",
};

/**
 * Normalização da pesquisa: a mesma que o cabeçalho aplica ao que é escrito
 * (`minúsculas, sem diacríticos, separadores uniformizados`), para que
 * "São Pedro", "sao-pedro" e "sao pedro" encontrem o mesmo.
 */
function normalizeQuery(value: string): string[] {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter((term) => term.length > 0);
}

function matchesSearch(summary: SpotSummary, terms: string[]): boolean {
  if (terms.length === 0) return true;
  const haystack = normalizeQuery(
    [summary.spot.name, summary.spot.alternateName, summary.spot.locality, summary.spot.municipality, summary.spot.region].join(" "),
  ).join(" ");
  return terms.every((term) => haystack.includes(term));
}

export default async function SpotsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const raw = params.buscar;
  const query = Array.isArray(raw) ? (raw[0] ?? "") : (raw ?? "");
  const terms = normalizeQuery(query);
  const searching = terms.length > 0;

  const nowEpochMs = Date.now();
  const { summaries, source } = await getAllSpotSummaries(nowEpochMs);
  const filtered = summaries.filter((summary) => matchesSearch(summary, terms));
  const ordered = sortByScore(filtered);

  const best = searching
    ? null
    : (ordered.find((summary) => summary.score.band !== "indisponivel") ?? null);
  const withData = summaries.filter((summary) => summary.score.band !== "indisponivel").length;

  const warn = source.mode !== "real" || source.stale || source.unavailable.length > 0;
  return (
    <div className="atlas-page">
      {warn && <DataStatusBanner source={source} />}
      <header className={best ? "atlas-cover" : "atlas-heading"}>
        <div className="atlas-cover-text">
          <h1>Onde está melhor agora</h1>
          <p>Praias por pontuação atual.</p>
          <Link className="atlas-button" href="/mapa"><IconMap size={17} /> Ver no mapa</Link>
        </div>
        {best && (
          <div className="atlas-cover-feature">
            <AtlasPhoto slug={best.spot.slug} name={best.spot.name} priority />
            <div className="atlas-feature-caption">
              <div>
                <p>Melhor pontuação agora</p>
                <h2><Link href={`/spots/${best.spot.slug}`}>{best.spot.name} <IconArrowRight size={20} /></Link></h2>
              </div>
              <div className="atlas-feature-score"><strong>{formatScore(best.score.value)}<small>/10</small></strong><span>{scoreBandLabel(best.score.band)}</span></div>
              <p className="atlas-feature-summary">{best.score.summary}</p>
            </div>
          </div>
        )}
      </header>
      {!warn && <DataStatusBanner source={source} />}

      {searching ? (
        <p className="glass glass-panel atlas-search-status" role="status">
          <span className="min-w-0 text-white/85">
            {ordered.length === 0 ? (
              <>Nenhum spot corresponde a “{query.trim()}”.</>
            ) : ordered.length === 1 ? (
              <>1 resultado para “{query.trim()}”.</>
            ) : (
              <>{ordered.length} resultados para “{query.trim()}”.</>
            )}
          </span>
          <Link
            href="/spots"
            className="atlas-button"
          >
            <IconClose size={13} />
            Limpar pesquisa
          </Link>
        </p>
      ) : null}

      <section aria-labelledby="todos-os-spots" className="flex flex-col gap-5">
        <div className="atlas-list-heading">
          <h2 id="todos-os-spots" className="font-display text-lg font-semibold text-white">
            {searching
              ? `${ordered.length} ${ordered.length === 1 ? "resultado" : "resultados"}`
              : `${SPOTS.length} praias acompanhadas`}
          </h2>
          <p className="text-xs text-white/55">
            {searching
              ? "Ordenados pela pontuação do momento."
              : withData === SPOTS.length
                ? scoreBandHint(best?.score.band ?? "razoavel")
                : `${withData} de ${SPOTS.length} com dados disponíveis neste momento.`}
          </p>
        </div>

        {ordered.length > 0 ? (
          <ul className="surf-print-grid">
            {ordered.map(summary => <li key={summary.spot.id}><SpotFlipCard summary={summary} /></li>)}
          </ul>
        ) : <SpotList
          summaries={ordered}
          nowEpochMs={nowEpochMs}
          emptyTitle={searching ? "Sem resultados para esta pesquisa" : undefined}
          emptyMessage={
            searching
              ? `Verifique a ortografia ou experimente o nome da praia, do concelho ou da região — por exemplo “peniche” ou “costa”.`
              : undefined
          }
        />}
      </section>

      <p className="atlas-footnote"><Link href="/sobre#fotografias">Créditos das fotografias</Link></p>
      <p className="text-xs leading-relaxed text-white/55">
        Todas as praias estão viradas a oeste, pelo que o vento favorável é, em
        quase todos os casos, de leste. Ainda assim, cada uma tem a sua própria
        janela de ondulação e o seu limite de altura — as diferenças entre
        pontuações vêm daí, não de regras genéricas aplicadas a todas.
      </p>
    </div>
  );
}
