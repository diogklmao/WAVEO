/**
 * WAVEO — avaliação de uma série horária.
 *
 * Passo intermédio entre os fornecedores e as vistas: pega nas horas já
 * normalizadas e produz, para cada uma, o estado de maré e o Surf Score.
 * Tanto a deteção da melhor janela como os resumos diários consomem esta
 * estrutura, o que garante que todos os ecrãs mostram exatamente os mesmos
 * números para a mesma hora.
 */

import type { HourlyForecast, ScoredHour, SurfSpot, TideState } from "../types";
import { computeSurfScore } from "./score";
import type { TideSeries } from "./tides";
import { tideStateAt } from "./tides";

// `ScoredHour` é definido no modelo de domínio, para que as camadas de
// apresentação o possam importar sem depender deste módulo.
export type { ScoredHour };

/**
 * Avalia uma série horária inteira.
 *
 * Por omissão não constrói os textos explicativos: a interface só os mostra
 * para a hora atual, e escrever uma explicação para cada uma das 168 horas de
 * cada spot dominava o tempo de renderização da página. `explainHour()`
 * produz a versão completa para a hora que é efetivamente apresentada.
 */
export function evaluateHours(
  spot: SurfSpot,
  hours: readonly HourlyForecast[],
  tideSeries: TideSeries,
  options: { explain?: boolean } = {},
): ScoredHour[] {
  const explain = options.explain ?? false;
  return hours.map((hour) => {
    const tide = tideStateAt(tideSeries, hour.epochMs);
    return {
      hour,
      tide,
      score: computeSurfScore({ spot, hour, tide, explain }),
    };
  });
}

/** Pontuação completa, com a explicação em PT-PT, de uma hora concreta. */
export function explainHour(
  spot: SurfSpot,
  hour: HourlyForecast,
  tide: TideState,
): ReturnType<typeof computeSurfScore> {
  return computeSurfScore({ spot, hour, tide });
}

/** Cada amostra representa o intervalo de uma hora a partir do seu início. */
export function currentEntry(
  scored: readonly ScoredHour[],
  epochMs: number,
): ScoredHour | null {
  return scored.find(({ hour }) =>
    hour.epochMs <= epochMs && epochMs < hour.epochMs + 3_600_000,
  ) ?? null;
}
