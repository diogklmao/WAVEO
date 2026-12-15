/**
 * WAVEO — estado dos dados.
 *
 * Este componente existe por causa de um requisito explícito: nunca apresentar
 * dados de demonstração como se fossem previsões reais, e nunca esconder que
 * falta informação. Por isso a hierarquia é deliberada — os dados de
 * demonstração têm o aviso mais forte da aplicação, e a indisponibilidade
 * parcial é dita por palavras em vez de ser deixada a um valor em branco.
 */

import { IconAlert, IconInfo, IconWave } from "@/components/icons";
import { cx } from "@/components/ui/Surface";
import {
  formatDayMonth,
  formatPortugalTime,
  formatPortugalTimeShort,
  portugalWallClockToEpoch,
} from "@/lib/time";
import type { DataSourceInfo, ProviderStatus } from "@/lib/types";

/**
 * Converte uma hora de parede de Portugal vinda de `DataSourceInfo`
 * ("2026-10-13T14:00") numa frase curta para o utilizador ("13 outubro, 14h").
 * A conversão explícita é necessária: interpretar a string como UTC somaria o
 * deslocamento do horário de verão.
 */
function formatCoveragePoint(localIso: string): string {
  const epochMs = portugalWallClockToEpoch(localIso);
  if (!Number.isFinite(epochMs)) return localIso;
  return `${formatDayMonth(epochMs)}, ${formatPortugalTimeShort(epochMs)}`;
}

const PROVIDER_STATUS_LABEL: Record<ProviderStatus, string> = {
  ok: "operacional",
  parcial: "parcial",
  erro: "indisponível",
  desativado: "desativado",
};

const PROVIDER_STATUS_TONE: Record<ProviderStatus, string> = {
  ok: "text-emerald-300",
  parcial: "text-amber-300",
  erro: "text-rose-300",
  desativado: "text-white/80",
};

export function DataStatusBanner({
  source,
  className,
}: {
  source: DataSourceInfo;
  className?: string;
}) {
  if (source.mode === "demo") {
    return (
      <div
        role="alert"
        className={cx(
          "rounded-2xl border border-signal-marginal/50 bg-[#352c20] p-4 sm:p-5",
          className,
        )}
      >
        <div className="flex items-start gap-3">
          <span className="mt-0.5 text-amber-200">
            <IconAlert size={20} />
          </span>
          <div className="min-w-0">
            <p className="text-base font-semibold text-amber-200">
              Dados de demonstração — não são previsões
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-white/85">
              Os fornecedores não responderam. Os valores apresentados foram
              gerados para demonstração. <strong className="font-semibold">
                Não utilize estes valores para decidir se vai surfar.
              </strong>
            </p>
            {source.notes.length > 0 ? (
              <details className="mt-2 text-sm text-white/80">
                <summary className="w-fit cursor-pointer py-1">Detalhes dos fornecedores</summary>
                <ul className="mt-1 space-y-1">
                  {source.notes.map((note) => <li key={note}>{note}</li>)}
                </ul>
              </details>
            ) : null}
          </div>
        </div>
      </div>
    );
  }

  const hasIssues = source.stale || source.mode === "parcial" || source.unavailable.length > 0;

  return (
    <div
      className={cx(
        "provider-status surface relative overflow-hidden",
        hasIssues && "border-signal-fair/45",
        className,
      )}
    >
      <div className="provider-content relative p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
          <div className="provider-message flex min-w-0 items-start gap-3">
            <span
              className={cx(
                "provider-icon mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg border",
                hasIssues
                  ? "border-amber-300/40 bg-amber-300/15 text-amber-200"
                  : "provider-icon-ok border-cyan-300/30 bg-cyan-300/15 text-cyan-100",
              )}
            >
              {hasIssues ? <IconInfo size={16} /> : <IconWave size={16} />}
            </span>
            <div className="min-w-0">
              <p className="provider-title text-sm font-semibold text-white">
                {source.stale
                  ? "A mostrar os últimos dados obtidos com sucesso"
                  : hasIssues
                    ? "Previsão obtida com dados incompletos"
                    : "Previsão obtida a partir dos fornecedores"}
              </p>
              <p className="provider-time mt-1 text-xs leading-relaxed text-white/75">
                {source.stale
                  ? "O fornecedor não respondeu ao pedido mais recente. Estes valores podem já estar desatualizados."
                  : `Dados obtidos às ${formatPortugalTime(source.fetchedAtEpochMs)} (hora de Portugal).`}
                {source.forecastStart && source.forecastEnd
                  ? ` Cobertura da previsão: ${formatCoveragePoint(source.forecastStart)} a ${formatCoveragePoint(source.forecastEnd)}.`
                  : ""}
              </p>

              {source.unavailable.length > 0 ? (
                <p className="mt-2 max-w-3xl text-xs leading-relaxed text-amber-200">
                  Sem dados para: {source.unavailable.join(", ")}. Estes fatores
                  são excluídos da pontuação e o seu peso é redistribuído pelos
                  restantes — não contam como condições más.
                </p>
              ) : null}
            </div>
          </div>
        </div>

        <details open={hasIssues || undefined} className="mt-2 pl-0 sm:pl-11">
          <summary className="w-fit cursor-pointer py-1 text-xs font-medium text-white/75">
            <span>Fontes e cobertura</span>
          </summary>
          {source.notes.length > 0 ? (
            <ul className="mt-1.5 max-w-3xl space-y-1 text-xs leading-relaxed text-white/80">
              {source.notes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          ) : null}
          <dl className="mt-4 grid gap-x-8 gap-y-3 border-t border-white/25 pt-3 text-xs min-[480px]:grid-cols-2 lg:grid-cols-3">
            {source.providers.map((provider) => (
              <div key={provider.id} className="min-w-0">
                <dt className="font-semibold break-words text-white">{provider.name}</dt>
                <dd className={cx("mt-0.5 break-words", PROVIDER_STATUS_TONE[provider.status])}>
                  {PROVIDER_STATUS_LABEL[provider.status]}
                  {provider.durationMs !== undefined
                    ? ` · ${Math.round(provider.durationMs)} ms`
                    : ""}
                </dd>
                {provider.missingVariables && provider.missingVariables.length > 0 ? (
                  <dd className="mt-0.5 max-w-[16rem] break-words text-white/80">
                    Falta: {provider.missingVariables.join(", ")}
                  </dd>
                ) : null}
              </div>
            ))}
          </dl>
        </details>
      </div>
    </div>
  );
}

/**
 * Aviso permanente e discreto sobre a natureza provisória da metodologia.
 * Mantém-se separado do estado dos dados porque é uma propriedade do motor de
 * pontuação, não da resposta de um fornecedor.
 */
export function MethodologyNotice({ className }: { className?: string }) {
  return (
    <p
      className={cx(
        "surface-raised px-4 py-3 text-xs leading-relaxed text-white/65",
        className,
      )}
    >
      <strong className="font-semibold text-white">Metodologia provisória.</strong>{" "}
      A pontuação combina altura de onda, período, direção do swell, vento e
      maré com pesos que ainda não foram validados no terreno. Os pesos e os
      limites de cada spot são configuráveis e podem mudar.
    </p>
  );
}
