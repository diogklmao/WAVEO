import Link from "next/link";
import { SPOTS } from "@/lib/spots";

export default function NotFound() {
  return (
    <div className="route-state">
      <header className="state-copy">
        <p className="chapter-label">Erro 404</p>
        <h1>Esta página não existe</h1>
        <p className="mt-4 leading-relaxed text-white/85">
          Verifique o endereço ou escolha uma das praias acompanhadas pela WAVEO.
        </p>
        <div className="state-actions">
          <Link href="/" className="account-submit">Voltar ao início</Link>
          <Link href="/mapa" className="state-link">Abrir o mapa</Link>
        </div>
      </header>
      <section aria-labelledby="spots-disponiveis">
        <h2 id="spots-disponiveis">Praias disponíveis</h2>
        <ul className="state-places">
          {SPOTS.map((spot) => (
            <li key={spot.id}>
              <Link href={`/spots/${spot.slug}`}>
                <strong>{spot.name}</strong>
                <small>{spot.region}</small>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
