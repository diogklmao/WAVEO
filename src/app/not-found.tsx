/**
 * WAVEO — página não encontrada.
 *
 * Uma praia que não existe é um caso plausível: os URLs são partilháveis e
 * escrever mal um slug é fácil. Em vez de um erro genérico, mostramos os spots
 * que existem.
 */

import Link from "next/link";
import { IconWave } from "@/components/icons";
import { PageIntro } from "@/components/layout/PageIntro";
import { SPOTS } from "@/lib/spots";

export default function NotFound() {
  return (
    <div className="flex flex-col gap-8">
      <PageIntro
        eyebrow="Erro 404"
        title="Esta página não existe"
        description="O endereço que abriu não corresponde a nenhuma praia nem a nenhuma secção da WAVEO. Se veio de uma ligação partilhada, é possível que o spot tenha sido removido ou que o nome esteja escrito de outra forma."
      />

      <section aria-labelledby="spots-disponiveis" className="flex flex-col gap-4">
        <h2 id="spots-disponiveis" className="font-display text-lg font-semibold text-white">
          Praias disponíveis
        </h2>

        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SPOTS.map((spot) => (
            <li key={spot.id}>
              <Link
                href={`/spots/${spot.slug}`}
                className="surface surface-interactive flex items-center gap-3 p-4"
              >
                <span className="text-cyan-200">
                  <IconWave size={18} />
                </span>
                <span className="min-w-0">
                  <span
                    className="block truncate text-sm font-semibold text-white"
                    title={spot.name}
                  >
                    {spot.name}
                  </span>
                  <span className="block truncate text-xs text-white/55">{spot.region}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <div className="flex flex-wrap gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-xl border border-cyan-300/50 bg-cyan-300/15 px-4 py-2.5 text-sm font-semibold text-cyan-100 transition-colors hover:bg-cyan-300/25"
        >
          Voltar ao início
        </Link>
        <Link
          href="/mapa"
          className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-medium text-white/85 transition-colors hover:border-cyan-300/50 hover:text-white"
        >
          Abrir o mapa
        </Link>
      </div>
    </div>
  );
}
