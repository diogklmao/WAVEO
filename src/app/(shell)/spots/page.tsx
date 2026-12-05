/**
 * WAVEO — todos os spots.
 *
 * Responde à segunda pergunta do produto: qual das praias próximas está melhor
 * agora. A ordenação é por pontuação, e os spots sem dados vão para o fim — em
 * nenhum caso para o princípio, porque "não sabemos" não é "está mau".
 */

import type { Metadata } from "next";
import Link from "next/link";
import { IconClose, IconTrophy } from "@/components/icons";
import { DataStatusBanner } from "@/components/layout/DataStatusBanner";
import { PageIntro } from "@/components/layout/PageIntro";
import { SpotList, sortByScore } from "@/components/spots/SpotList";
import { ScoreBadge } from "@/components/ui/Surface";
import { getAllSpotSummaries } from "@/lib/forecast";
import { formatScore, scoreBandHint, scoreBandLabel } from "@/lib/format";
import { SPOTS } from "@/lib/spots";
import type { SpotSummary } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Spots",
  description:
    "As praias acompanhadas pela WAVEO, ordenadas pela pontuação de surf do momento. Matosinhos, Leça da Palmeira, Espinho, Peniche, Ericeira e Costa da Caparica.",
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
    `${summary.spot.name} ${summary.spot.municipality} ${summary.spot.region}`,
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

  return (
    <div className="flex flex-col gap-8">
      <PageIntro
        eyebrow="Comparação"
        title="Onde está melhor agora"
        description="A mesma pontuação, calculada com as características próprias de cada praia. Uma ondulação que funciona em Peniche pode não funcionar em Espinho — a orientação da praia, o tipo de fundo e a tolerância ao vento são diferentes."
      />

      <DataStatusBanner source={source} />

      {searching ? (
        <p className="surface flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm" role="status">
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
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white/85 transition-colors hover:border-cyan-300/50 hover:text-white"
          >
            <IconClose size={13} />
            Limpar pesquisa
          </Link>
        </p>
      ) : null}

      {best ? (
        <section className="surface surface-accent flex flex-wrap items-center justify-between gap-x-8 gap-y-4 p-5 sm:p-6">
          <div className="flex min-w-0 items-start gap-4">
            <span className="mt-0.5 shrink-0 text-cyan-200">
              <IconTrophy size={22} />
            </span>
            <div className="min-w-0">
              <p className="label-eyebrow">Melhor pontuação agora</p>
              <h2 className="font-display mt-1.5 text-xl font-bold text-white">
                {best.spot.name}
              </h2>
              <p className="mt-1 max-w-2xl text-sm leading-relaxed text-white/75">
                {best.score.summary}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="metric-hero font-mono text-3xl tabular-nums">
                {formatScore(best.score.value)}
              </p>
              <p className="text-xs text-white/65">{scoreBandLabel(best.score.band)}</p>
            </div>
            <ScoreBadge score={best.score.value} band={best.score.band} showValue={false} />
          </div>
        </section>
      ) : null}

      <section aria-labelledby="todos-os-spots" className="flex flex-col gap-5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">            <h2 id="todos-os-spots" className="font-display text-lg font-semibold text-white">
            {searching
              ? `${ordered.length} ${ordered.length === 1 ? "resultado" : "resultados"}`
              : `${SPOTS.length} spots acompanhados`}
          </h2>
          <p className="text-xs text-white/55">
            {searching
              ? "Ordenados pela pontuação do momento."
              : withData === SPOTS.length
                ? scoreBandHint(best?.score.band ?? "razoavel")
                : `${withData} de ${SPOTS.length} com dados disponíveis neste momento.`}
          </p>
        </div>

        <SpotList
          summaries={ordered}
          nowEpochMs={nowEpochMs}
          emptyTitle={searching ? "Sem resultados para esta pesquisa" : undefined}
          emptyMessage={
            searching
              ? `Verifique a ortografia ou experimente o nome da praia, do concelho ou da região — por exemplo “peniche” ou “costa”.`
              : undefined
          }
        />
      </section>

      <p className="text-xs leading-relaxed text-white/55">
        Todas as praias estão viradas a oeste, pelo que o vento favorável é, em
        quase todos os casos, de leste. Ainda assim, cada uma tem a sua própria
        janela de ondulação e o seu limite de altura — as diferenças entre
        pontuações vêm daí, não de regras genéricas aplicadas a todas.
      </p>
    </div>
  );
}
