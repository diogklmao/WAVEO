"use client";

import Link from "next/link";
import { useEffect } from "react";
import { SPOTS } from "@/lib/spots";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") {
      console.error("WAVEO — erro na renderização:", error);
    }
  }, [error]);

  return (
    <div className="route-state">
      <section className="state-copy">
        <p className="chapter-label">Página indisponível</p>
        <h1>Falha no carregamento</h1>
        <p className="mt-4 leading-relaxed text-white/85">
          Verifique a ligação e tente novamente. Sem uma previsão recente, as condições do mar ficam por avaliar.
        </p>
        <div className="state-actions">
          <button type="button" onClick={reset} className="account-submit">Tentar novamente</button>
          <Link href="/sobre" className="state-link">Como funcionam os dados</Link>
        </div>
        <details className="mt-5 text-sm text-white/75">
          <summary className="cursor-pointer py-2">Detalhes técnicos</summary>
          {error.digest && <p>Referência do erro: {error.digest}</p>}
          <p>Com <code className="break-all">WAVEO_ENABLE_DEMO_DATA=true</code> na configuração, a aplicação pode apresentar dados de demonstração identificados quando os fornecedores falham.</p>
        </details>
      </section>
      <section aria-labelledby="alternativas">
        <h2 id="alternativas">Consultar outra praia</h2>
        <p className="mt-2 text-sm text-white/75">Uma falha num fornecedor pode afetar várias praias.</p>
        <ul className="state-places">
          {SPOTS.map((spot) => (
            <li key={spot.id}><Link href={`/spots/${spot.slug}`}>{spot.name}</Link></li>
          ))}
        </ul>
      </section>
    </div>
  );
}
