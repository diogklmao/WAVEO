"use client";

/**
 * WAVEO — fronteira de erro.
 *
 * Cobre o caso mais provável de falha total: nenhum fornecedor respondeu e os
 * dados de demonstração estão desativados. A mensagem diz isso por palavras em
 * vez de mostrar uma pilha de exceção, e oferece as duas saídas que realmente
 * resolvem o problema — tentar de novo ou ver outra praia.
 */

import Link from "next/link";
import { useEffect } from "react";
import { IconAlert, IconWave } from "@/components/icons";
import { SPOTS } from "@/lib/spots";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // O Next já registou o erro no servidor. Aqui só o tornamos visível durante
    // o desenvolvimento, sem o apresentar ao utilizador em produção.
    if (process.env.NODE_ENV !== "production") {
      console.error("WAVEO — erro na renderização:", error);
    }
  }, [error]);

  return (
    <div className="flex flex-col gap-8">
      <div className="surface surface-accent flex flex-col items-start gap-4 p-6 sm:p-8">
        <span className="flex size-11 items-center justify-center rounded-2xl border border-rose-300/40 bg-rose-300/10 text-rose-200">
          <IconAlert size={22} />
        </span>

        <div>
          <p className="label-eyebrow">Falha ao preparar a página</p>
          <h1 className="font-display mt-2 text-2xl font-bold text-white">
            Não foi possível obter a previsão
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/75">
            A causa mais provável é que os fornecedores de dados não tenham
            respondido e não exista nenhuma previsão recente em cache para
            apresentar. Em qualquer dos casos, isto é uma falha de acesso aos
            dados — não significa que o mar esteja mau.
          </p>          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/65">
            Verifique a ligação à Internet e tente novamente dentro de alguns
            minutos.
            Se o problema persistir, os dados de demonstração podem ser
            ativados definindo <code className="font-mono text-xs text-cyan-100">WAVEO_ENABLE_DEMO_DATA=true</code>{" "}
            no ficheiro de ambiente — nesse caso, toda a aplicação fica
            marcada como demonstração.
          </p>
        </div>

        {error.digest ? (
          <p className="font-mono text-[0.6875rem] text-white/50">
            Referência do erro: {error.digest}
          </p>
        ) : null}

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-2 rounded-xl border border-cyan-300/50 bg-cyan-300/15 px-4 py-2.5 text-sm font-semibold text-cyan-100 transition-colors hover:bg-cyan-300/25 active:scale-95"
          >
            Tentar novamente
          </button>
          <Link
            href="/sobre"
            className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-medium text-white/85 transition-colors hover:border-cyan-300/50 hover:text-white"
          >
            Como funcionam os dados
          </Link>
        </div>
      </div>

      <section aria-labelledby="alternativas" className="flex flex-col gap-4">
        <h2 id="alternativas" className="font-display text-lg font-semibold text-white">
          Enquanto isso
        </h2>
        <p className="max-w-3xl text-sm leading-relaxed text-white/65">
          As páginas de cada praia partilham a mesma fonte de dados, por isso é
          provável que também não respondam neste momento. Ainda assim, pode
          abrir qualquer uma delas para tentar de novo.
        </p>

        <ul className="flex flex-wrap gap-2">
          {SPOTS.map((spot) => (
            <li key={spot.id}>
              <Link
                href={`/spots/${spot.slug}`}
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/8 px-3 py-2 text-sm text-white/85 transition-colors hover:border-cyan-300/50 hover:text-white"
              >
                <IconWave size={14} />
                {spot.name}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
