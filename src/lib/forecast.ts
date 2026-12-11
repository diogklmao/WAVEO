/**
 * WAVEO — camada de orquestração da previsão.
 *
 * Responsabilidades:
 *
 *  1. Pedir todos os spots numa só chamada a cada fornecedor. Como o
 *     Open-Meteo aceita vários pontos por pedido, acrescentar uma praia
 *     mantém o número de pedidos HTTP por atualização.
 *  2. Guardar o resultado em cache e partilhar pedidos concorrentes.
 *  3. Se um fornecedor falhar, servir a última versão conhecida (marcada como
 *     desatualizada) em vez de deixar o utilizador sem nada.
 *  4. Se todos falharem e os dados de demonstração estiverem ativos, gerar
 *     dados sintéticos claramente identificados.
 *
 * A pontuação é recalculada em cada pedido, a partir das horas em cache. Isto
 * garante que "agora" está sempre correto, mesmo quando os dados têm alguns
 * minutos, sem custo relevante: pontuar as séries horárias é uma operação
 * trivial em memória.
 */

import { configuredForecastDays, configuredTimeoutMs, configuredTtlMs, demoDataEnabled, TtlCache } from "./cache";
import { SPOTS, getSpotBySlug, spotCoordinates } from "./spots";
import { buildDailySummaries } from "./surf/daily";
import { currentEntry, evaluateHours, explainHour, type ScoredHour } from "./surf/evaluate";
import { findBestHour, findBestWindow, sessionHours } from "./surf/windows";
import { buildTideSeries, tideStateAt, upcomingExtremes, type TideSeries } from "./surf/tides";
import type {
  DataMode,
  DataSourceInfo,
  HourlyForecast,
  ProviderReport,
  SpotForecast,
  SpotSummary,
  SurfScore,
  SurfSpot,
  SurfWindow,
} from "./types";
import { generateDemoHours } from "./providers/demo";
import { mergeHours } from "./providers/merge";
import { fetchMarine, marineIdentity } from "./providers/openmeteo-marine";
import { getTideProvider, tideIdentity } from "./providers/openmeteo-tide";
import { fetchWeather, weatherIdentity } from "./providers/openmeteo-weather";
import {
  PROVIDER_IDS,
  type ProviderIdentity,
} from "./providers/types";

/* =============================================================================
   Estruturas internas
   ============================================================================= */

interface SpotBundleEntry {
  spot: SurfSpot;
  hours: HourlyForecast[];
  tideSeries: TideSeries;
  /**
   * Série já pontuada, sem os textos explicativos.
   *
   * A pontuação de uma hora depende apenas dos dados dessa hora e das
   * características do spot, não do instante do pedido — pelo que pode viver
   * aqui, na cache, em vez de ser recalculada em cada visita.
   */
  scored: ScoredHour[];
}

interface ForecastBundle {
  entries: SpotBundleEntry[];
  reports: ProviderReport[];
  unavailable: string[];
  notes: string[];
  mode: DataMode;
  fetchedAt: number;
  fetchedAtIso: string;
}

/**
 * A cache sobrevive ao recarregamento a quente em desenvolvimento.
 *
 * Sem isto, cada alteração de código reavalia este módulo, esquece as séries
 * já obtidas e volta a pedir os três fornecedores — o que tornava cada
 * navegação lenta depois de uma edição. Em produção há uma instância por
 * processo, exatamente como antes.
 */
const cacheHost = globalThis as typeof globalThis & {
  __waveoBundleCache?: TtlCache<ForecastBundle>;
};
const nextRefresh = new Map<string, number>();
const bundleCache = (cacheHost.__waveoBundleCache ??= new TtlCache<ForecastBundle>(8));

/* =============================================================================
   API pública
   ============================================================================= */

/** Previsão completa de um spot, pronta a apresentar. */
export async function getSpotForecast(
  slug: string,
  nowMs: number = Date.now(),
): Promise<SpotForecast | null> {
  const spot = getSpotBySlug(slug);
  if (!spot) return null;

  const bundle = await getForecastBundle();
  const entry = bundle.entries.find((e) => e.spot.id === spot.id);
  if (!entry) return null;

  return assembleSpotForecast(entry, bundle, nowMs);
}

/**
 * Resumos de todos os spots. Usado pelo mapa, pela lista de spots e pela
 * comparação, para que todos mostrem exatamente a mesma pontuação.
 */
export async function getAllSpotSummaries(
  nowMs: number = Date.now(),
): Promise<{ summaries: SpotSummary[]; source: DataSourceInfo }> {
  const bundle = await getForecastBundle();
  const summaries = bundle.entries.map((entry) =>
    assembleSpotSummary(entry, bundle, nowMs),
  );
  return {
    summaries,
    source: buildSourceInfo(bundle, bundle.entries[0]),
  };
}

/** Dados públicos que a faixa de praias e a comparação efetivamente mostram. */
export async function getDashboardPeers(nowMs: number, compare: boolean) {
  const bundle = await getForecastBundle();
  return bundle.entries.map((entry) => {
    const scored = scoredSeries(entry);
    const current = currentEntry(scored, nowMs);
    return {
      spot: { id: entry.spot.id, slug: entry.spot.slug, name: entry.spot.name },
      score: current?.score ?? unavailableScore(),
      current: current?.hour ?? null,
      bestWindow: compare ? findBestWindow(sessionHours(entry.spot, scored), nowMs) : null,
    };
  });
}

/** Lista de slugs disponíveis, para rotas estáticas. */
export function availableSpotSlugs(): string[] {
  return SPOTS.map((s) => s.slug);
}

/** Limpa a cache de previsão. Usado em testes e em desenvolvimento. */
export function clearForecastCache(): void {
  bundleCache.clear();
  nextRefresh.clear();
}

/* =============================================================================
   Construção do pacote de dados
   ============================================================================= */

async function getForecastBundle(): Promise<ForecastBundle> {
  const forecastDays = configuredForecastDays();
  const key = `bundle:v3:${forecastDays}`;

  const cached = bundleCache.get(key);
  if (cached) return cached;

  const refresh = () => bundleCache.resolve(key, configuredTtlMs(), () =>
    buildBundle(forecastDays, key),
  );
  const stale = bundleCache.getStale(key);
  if (!stale) return refresh();

  // Une requisições concorrentes e limita as novas tentativas durante uma falha.
  if (Date.now() >= (nextRefresh.get(key) ?? 0)) {
    nextRefresh.set(key, Date.now() + Math.min(configuredTtlMs(), 30_000));
    void refresh().catch(() => { /* O último pacote continua marcado como expirado. */ });
  }
  return {
    ...stale.value,
    mode: stale.value.mode === "demo" ? "demo" : "parcial",
    notes: [...stale.value.notes, "A atualização está pendente. São apresentados os últimos dados obtidos."],
  };
}

async function buildBundle(forecastDays: number, cacheKey: string): Promise<ForecastBundle> {
  const marinePoints = spotCoordinates("marine");

  const timeoutMs = configuredTimeoutMs();
  const context = {
    timeoutMs,
    signal: AbortSignal.timeout(timeoutMs),
    forecastDays,
  };

  const [marineResult, weatherResult, tideResult] = await Promise.allSettled([
    fetchMarine(marinePoints, context),
    fetchWeather(spotCoordinates(), context),
    getTideProvider().fetchTides(marinePoints, context),
  ]);

  const reports: ProviderReport[] = [];
  const marine = settled(marineResult, reports, marineIdentity());
  const weather = settled(weatherResult, reports, weatherIdentity());
  const tide = settled(tideResult, reports, tideIdentity());

  const marineOk = marine.series.some((s) => s.hours.length > 0);
  const weatherOk = weather.series.some((s) => s.hours.length > 0);

  // Nenhum fornecedor essencial respondeu: ou usamos demonstração, ou falhamos.
  if (!marineOk && !weatherOk) {
    const previous = bundleCache.getStale(cacheKey);
    if (demoDataEnabled() && (!previous || previous.value.mode === "demo")) {
      return buildDemoBundle(forecastDays, reports);
    }
    throw new Error(
      "Não foi possível obter dados de nenhum fornecedor. Verifique a ligação à Internet ou ative os dados de demonstração com WAVEO_ENABLE_DEMO_DATA=true.",
    );
  }

  const entries: SpotBundleEntry[] = SPOTS.map((spot, index) =>
    buildSpotEntry(
      spot,
      mergeHours(
        marine.series[index]?.hours ?? [],
        weather.series[index]?.hours ?? [],
        tide.series[index]?.hours ?? [],
      ),
    ),
  );

  const unavailable = collectUnavailable(reports);
  const tideOk = tide.series.some((s) => s.hours.some((h) => h.seaLevelHeight !== null));
  const mode: DataMode =
    marineOk && weatherOk && tideOk && unavailable.length === 0 ? "real" : "parcial";

  return {
    entries,
    reports,
    unavailable,
    notes: buildNotes({ mode, marineOk, weatherOk, tideOk }),
    mode,
    fetchedAt: Date.now(),
    fetchedAtIso: new Date().toISOString(),
  };
}

function buildDemoBundle(
  forecastDays: number,
  providerReports: readonly ProviderReport[],
): ForecastBundle {
  const now = Date.now();
  return {
    entries: SPOTS.map((spot) =>
      buildSpotEntry(spot, generateDemoHours(spot, { nowMs: now, forecastDays })),
    ),
    reports: [
      ...providerReports,
      {
        id: PROVIDER_IDS.demo,
        name: "Dados de demonstração (WAVEO)",
        role: "Séries sintéticas geradas localmente para pré-visualização da interface",
        endpoint: "local",
        license: "N/A — dados gerados",
        attribution: "Valores gerados por WAVEO. Não são previsões.",
        status: "ok",
        message:
          "Nenhum fornecedor real respondeu. Estão a ser apresentados dados de demonstração, que não descrevem o mar real.",
      },
    ],
    unavailable: [],
    notes: [
      "Os fornecedores de dados não responderam. Estes valores são gerados localmente para demonstrar a interface e não são previsões.",
      "Para desativar os dados de demonstração, defina WAVEO_ENABLE_DEMO_DATA=false.",
    ],
    mode: "demo",
    fetchedAt: now,
    fetchedAtIso: new Date(now).toISOString(),
  };
}

/**
 * Converte um resultado de `Promise.allSettled` no relatório correspondente.
 *
 * A identidade do fornecedor é passada explicitamente porque uma promessa
 * rejeitada não traz consigo relatório nenhum: sem isto, o utilizador veria um
 * erro atribuído a um "Fornecedor" sem nome, sem saber qual dos serviços
 * falhou.
 */
function settled<T>(
  result: PromiseSettledResult<{ series: { hours: T[] }[]; report: ProviderReport }>,
  reports: ProviderReport[],
  identity: ProviderIdentity,
): { series: { hours: T[] }[] } {
  if (result.status === "fulfilled") {
    reports.push(result.value.report);
    return { series: result.value.series };
  }
  const message =
    result.reason instanceof Error ? result.reason.message : String(result.reason);
  reports.push({
    ...identity,
    status: "erro",
    message,
  });
  return { series: [] };
}

/* =============================================================================
   Montagem por spot
   ============================================================================= */

/**
 * Constrói a entrada de um spot no pacote de dados: maré derivada e série
 * pontuada. É o trabalho caro, e é feito uma vez por pacote, não por pedido.
 */
function buildSpotEntry(
  spot: SurfSpot,
  hours: HourlyForecast[],
): SpotBundleEntry {
  const tideSeries = buildTideSeries(hours);
  const entry = {
    spot,
    hours,
    tideSeries,
    // Sem explicações: só a hora apresentada como "agora" as recebe.
    scored: evaluateHours(spot, hours, tideSeries),
  };
  if (process.env.NODE_ENV !== "production") developmentScores.set(entry, entry.scored);
  return entry;
}

function assembleSpotForecast(
  entry: SpotBundleEntry,
  bundle: ForecastBundle,
  nowMs: number,
): SpotForecast {
  const { spot, hours, tideSeries } = entry;
  // A hora apresentada como "agora" recebe a explicação completa; as restantes
  // mantêm a versão leve que já vem da cache.
  const scored = withExplainedCurrent(spot, scoredSeries(entry), nowMs);
  const current = currentEntry(scored, nowMs);

  const eligible = sessionHours(spot, scored);
  const bestWindow = findBestWindow(eligible, nowMs);
  const bestWindow24h = findBestWindow(eligible, nowMs, { horizonHours: 24 });

  return {
    spot,
    hours,
    scored,
    current: current?.hour ?? null,
    score: current?.score ?? unavailableScore(),
    tide: current?.tide ?? tideStateAt(tideSeries, nowMs),
    tideExtremes: upcomingExtremes(tideSeries, nowMs),
    bestWindow,
    bestWindow24h,
    daily: buildDailySummaries(spot, scored, nowMs),
    source: buildSourceInfo(bundle, entry),
  };
}

function assembleSpotSummary(
  entry: SpotBundleEntry,
  bundle: ForecastBundle,
  nowMs: number,
): SpotSummary {
  const { spot, tideSeries } = entry;
  const scored = scoredSeries(entry);
  const current = currentEntry(scored, nowMs);

  return {
    spot,
    current: current?.hour ?? null,
    score: current
      ? explainHour(spot, current.hour, current.tide)
      : unavailableScore(),
    tide: current?.tide ?? tideStateAt(tideSeries, nowMs),
    bestWindow: findBestWindow(sessionHours(spot, scored), nowMs),
    daily: buildDailySummaries(spot, scored, nowMs),
    source: buildSourceInfo(bundle, entry),
  };
}

/**
 * Série pontuada de um spot.
 *
 * Em produção vem pronta da cache do pacote. Em desenvolvimento é recalculada
 * uma vez por entrada após recarregar o módulo: a cache sobrevive ao HMR e, durante o ajuste do motor, isso
 * faria a interface mostrar números que já não correspondem ao código.
 */
const developmentScores = new WeakMap<SpotBundleEntry, ScoredHour[]>();

function scoredSeries(entry: SpotBundleEntry): ScoredHour[] {
  if (process.env.NODE_ENV === "production") return entry.scored;
  let scored = developmentScores.get(entry);
  if (!scored) {
    scored = evaluateHours(entry.spot, entry.hours, entry.tideSeries);
    developmentScores.set(entry, scored);
  }
  return scored;
}

/**
 * Devolve a série com a hora atual pontuada em detalhe.
 *
 * A avaliação das séries é feita sem construir frases (`explain: false`),
 * porque só uma hora é mostrada fator a fator. Substituir apenas essa entrada
 * mantém a coerência de `scored` para quem lê a hora atual a partir dele.
 */
function withExplainedCurrent(
  spot: SurfSpot,
  scored: ScoredHour[],
  nowMs: number,
): ScoredHour[] {
  const current = currentEntry(scored, nowMs);
  if (!current) return scored;

  const explained: ScoredHour = {
    ...current,
    score: explainHour(spot, current.hour, current.tide),
  };

  return scored.map((entry) =>
    entry.hour.epochMs === current.hour.epochMs ? explained : entry,
  );
}

/** Pontuação vazia, usada quando não há sequer uma hora para avaliar. */
export function unavailableScore(): SurfScore {
  return {
    value: 0,
    band: "indisponivel",
    label: "Sem dados",
    confidence: 0,
    factors: [],
    summary:
      "Não foi possível obter dados para este spot. Isto não significa que as condições sejam más — significa que não sabemos.",
    biggestLimiter: null,
    biggestStrength: null,
    provisional: true,
  };
}

/* =============================================================================
   Proveniência
   ============================================================================= */

function buildSourceInfo(
  bundle: ForecastBundle,
  entry: SpotBundleEntry | undefined,
): DataSourceInfo {
  const isDemo = bundle.mode === "demo";
  const hours = entry?.hours ?? [];
  const first = hours[0];
  const last = hours[hours.length - 1];

  const unavailable = [...bundle.unavailable];
  if (hours.length > 0 && !hours.some((h) => h.seaLevelHeight !== null)) {
    unavailable.push("Maré");
  }

  const notes = [...bundle.notes];
  if (isDemo) {
    notes.unshift(
      "DADOS DE DEMONSTRAÇÃO: estes valores foram gerados localmente e não são previsões reais.",
    );
  }

  return {
    mode: isDemo ? "demo" : bundle.mode,
    fetchedAt: bundle.fetchedAtIso,
    fetchedAtEpochMs: bundle.fetchedAt,
    forecastStart: first ? first.time : null,
    forecastEnd: last ? last.time : null,
    timezone: "Europe/Lisbon",
    providers: bundle.reports,
    modelRunAvailable: false,
    notes,
    unavailable: dedupe(unavailable),
    stale: Date.now() - bundle.fetchedAt > configuredTtlMs(),
  };
}

function buildNotes(context: {
  mode: DataMode;
  marineOk: boolean;
  weatherOk: boolean;
  tideOk: boolean;
}): string[] {
  const notes: string[] = [
    "O Open-Meteo não expõe o ciclo de execução do modelo na API pública. É apresentada a hora em que os dados foram obtidos, em vez de uma hora de execução que não podemos verificar.",
  ];
  if (!context.marineOk) {
    notes.push(
      "Não foi possível obter a previsão marítima. Sem altura e período de onda não há pontuação de surf.",
    );
  }
  if (!context.weatherOk) {
    notes.push(
      "Não foi possível obter a previsão meteorológica. O vento não entra na pontuação e a confiança é reduzida.",
    );
  }
  if (!context.tideOk) {
    notes.push(
      "Não foi possível obter a altura do nível do mar. A maré é apresentada como indisponível e não entra na pontuação.",
    );
  }
  return notes;
}

/** Nomes em PT-PT para as variáveis que os fornecedores não devolveram. */
const VARIABLE_LABELS: Record<string, string> = {
  wave_height: "Altura de onda",
  wave_period: "Período da onda",
  wave_direction: "Direção da onda",
  swell_wave_height: "Altura do swell",
  swell_wave_period: "Período do swell",
  swell_wave_direction: "Direção do swell",
  secondary_swell_wave_height: "Swell secundário",
  secondary_swell_wave_period: "Período do swell secundário",
  secondary_swell_wave_direction: "Direção do swell secundário",
  wind_wave_height: "Onda de vento",
  wind_wave_period: "Período da onda de vento",
  wind_wave_direction: "Direção da onda de vento",
  sea_surface_temperature: "Temperatura da água",
  sea_level_height_msl: "Maré",
  wind_speed_10m: "Vento",
  wind_gusts_10m: "Rajadas",
  wind_direction_10m: "Direção do vento",
  temperature_2m: "Temperatura do ar",
  apparent_temperature: "Temperatura aparente",
  precipitation: "Precipitação",
  cloud_cover: "Nebulosidade",
  weather_code: "Estado do tempo",
  is_day: "Indicador dia/noite",
};

function collectUnavailable(reports: readonly ProviderReport[]): string[] {
  const labels: string[] = [];
  for (const report of reports) {
    for (const variable of report.missingVariables ?? []) {
      labels.push(VARIABLE_LABELS[variable] ?? variable);
    }
  }
  return dedupe(labels);
}

function dedupe(values: readonly string[]): string[] {
  return [...new Set(values)];
}

/* =============================================================================
   Reexportações convenientes
   ============================================================================= */

export { findBestHour };
export type { ScoredHour, TideSeries, SurfWindow };
