"use client";

/**
 * WAVEO — mapa interativo.
 *
 * Carregado apenas no cliente (`ssr: false`), porque o MapLibre precisa de WebGL
 * e de um elemento com dimensões reais. É o único componente da aplicação com
 * esta restrição, e o painel que o envolve mostra uma lista equivalente
 * enquanto o mapa não está pronto — de modo que a informação nunca depende de o
 * mapa carregar.
 *
 * A inicialização está protegida: se o WebGL não estiver disponível (browser
 * antigo, política de hardware, contentor sem GPU), o mapa falha em silêncio e
 * o painel continua a funcionar. O mesmo princípio se aplica à cartografia de
 * base: se os tiles não chegarem, o mapa di-lo em vez de ficar em branco.
 */

import { useEffect, useRef, useState } from "react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

import { IconAlert } from "@/components/icons";
import { formatScore, scoreColor } from "@/lib/format";
import type { ScoreBand } from "@/lib/types";

export interface SpotMapPoint {
  slug: string;
  name: string;
  lat: number;
  lon: number;
  score: number;
  band: ScoreBand;
}

/** Identificador da fonte raster. É por este nome que se reconhecem os erros
 *  de tiles, que têm de ser distinguidos de erros do mapa em geral. */
const BASEMAP_SOURCE = "carto-light";

/**
 * Chave gratuita da CARTO (https://carto.com/basemaps/apikey).
 *
 * Desde 25 de setembro de 2026 os tiles raster não são servidos sem chave: sem
 * ela, a CARTO serve os tiles com a marca de água "API KEY REQUIRED". A chave
 * pede-se sem conta, chega por email em minutos e é gratuita até 5 milhões de
 * pedidos de tiles por mês em uso não comercial (1 milhão em comercial). A
 * atribuição à CARTO e ao OpenStreetMap é a outra condição do uso gratuito.
 */
const BASEMAP_KEY = process.env.NEXT_PUBLIC_CARTO_BASEMAP_KEY;

/** URL de um tile, com a chave quando existe. Sem chave o pedido continua a
 *  funcionar, mas a CARTO responde com o aviso de chave em falta. */
function tileUrl(subdomain: string): string {
  const key = BASEMAP_KEY ? `?key=${encodeURIComponent(BASEMAP_KEY)}` : "";
  return `https://${subdomain}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}@2x.png${key}`;
}

/**
 * Fundo de mapa: tiles raster da CARTO, sobre dados do OpenStreetMap.
 * A atribuição é obrigatória e é apresentada pelo próprio controlo do MapLibre.
 */
const BASEMAP_STYLE: maplibregl.StyleSpecification = {
  version: 8,
  sources: {
    [BASEMAP_SOURCE]: {
      type: "raster",
      tiles: [tileUrl("a"), tileUrl("b"), tileUrl("c")],
      tileSize: 256,
      maxzoom: 20,
      attribution:
        '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · © <a href="https://carto.com/attributions">CARTO</a>',
    },
  },
  layers: [
    {
      id: "background",
      type: "background",
      paint: { "background-color": "#e9e0cc" },
    },
    {
      id: "carto-light",
      type: "raster",
      source: BASEMAP_SOURCE,
      paint: { "raster-opacity": 0.95 },
    },
  ],
};

const PORTUGAL_CENTER: [number, number] = [-9.1, 39.6];

/**
 * Passados estes milissegundos sem que o mapa tenha desenhado nada, mostramos a
 * área na mesma.
 *
 * A sobreposição de carregamento não pode depender só do evento `load`: se os
 * tiles estiverem bloqueados por uma rede restritiva, esse evento pode nunca
 * chegar e a sobreposição ficaria para sempre por cima de um mapa que, na
 * verdade, está a funcionar. Mostrar cedo e completar depois é sempre melhor do
 * que esconder.
 */
const READY_TIMEOUT_MS = 5000;

/**
 * Prazo para a cartografia de base dar sinal de vida. Se ao fim deste tempo não
 * tiver chegado um único tile, o mapa di-lo em vez de ficar em branco.
 *
 * É mais generoso do que `READY_TIMEOUT_MS` de propósito: o mapa já está
 * visível, e é preferível esperar uns segundos a mais do que acusar uma falha
 * numa ligação apenas lenta.
 */
const BASEMAP_TIMEOUT_MS = 8000;

export default function SpotMap({
  points,
  selectedSlug,
  onSelect,
  className,
}: {
  points: SpotMapPoint[];
  selectedSlug: string | null;
  onSelect: (slug: string) => void;
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef(new Map<string, { marker: maplibregl.Marker; el: HTMLButtonElement }>());
  const onSelectRef = useRef(onSelect);
  const previousSelection = useRef<string | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [basemapMissing, setBasemapMissing] = useState(false);

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  /* --- Criação do mapa ---------------------------------------------------- */
  useEffect(() => {
    const container = containerRef.current;
    // Cópia local da referência: o `cleanup` tem de limpar exactamente o mapa
    // de marcadores deste efeito, e não o que a ref apontar mais tarde.
    const markers = markersRef.current;
    if (!container || mapRef.current) return;
    if (typeof window === "undefined") return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let map: maplibregl.Map;
    try {
      map = new maplibregl.Map({
        container,
        style: BASEMAP_STYLE,
        center: PORTUGAL_CENTER,
        zoom: 6.1,
        minZoom: 5,
        maxZoom: 15,
        dragRotate: false,
        pitchWithRotate: false,
        attributionControl: false,
        fadeDuration: reduceMotion ? 0 : 300,
      });
    } catch {
      // Sem contexto WebGL: o painel que envolve o mapa continua utilizável.
      setFailed(true);
      return;
    }

    map.addControl(new maplibregl.AttributionControl({ compact: true }), "bottom-right");
    map.addControl(
      new maplibregl.NavigationControl({ showCompass: false, visualizePitch: false }),
      "top-right",
    );
    map.touchZoomRotate.disableRotation();

    // `load` é o sinal "está tudo pronto", mas chega tarde e pode não chegar de
    // todo. O primeiro `render` é o sinal "já há algo desenhado" — é esse que
    // interessa para retirar a sobreposição. O temporizador cobre o caso em que
    // nenhum dos dois acontece.
    let shown = false;
    const showMap = () => {
      if (shown) return;
      shown = true;
      setReady(true);
    };
    map.once("load", showMap);
    map.once("render", showMap);
    const readyTimer = window.setTimeout(showMap, READY_TIMEOUT_MS);

    // Uma cartografia que não chega não pode parecer um mapa vazio. O sinal
    // usado é a ausência de dados, não a presença de erros: seja qual for a
    // razão (rede restritiva, DNS, URL errado), o que se observa é que nenhum
    // tile chegou. Ao primeiro tile que entre, o aviso desaparece sozinho.
    let tileSeen = false;
    map.on("data", (event) => {
      if (event.dataType !== "source") return;
      // O evento `data` é tipado de forma larga pelo MapLibre; quando
      // `dataType === "source"` o que chega é, de facto, um
      // `MapSourceDataEvent`, que traz `sourceId` e `tile`.
      const { sourceId, tile } = event as maplibregl.MapSourceDataEvent;
      if (sourceId !== BASEMAP_SOURCE || !tile) return;
      tileSeen = true;
      setBasemapMissing(false);
    });
    const basemapTimer = window.setTimeout(() => {
      if (!tileSeen) setBasemapMissing(true);
    }, BASEMAP_TIMEOUT_MS);

    mapRef.current = map;

    const observer =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => map.resize())
        : null;
    observer?.observe(container);

    return () => {
      window.clearTimeout(readyTimer);
      window.clearTimeout(basemapTimer);
      observer?.disconnect();
      markers.clear();
      map.remove();
      mapRef.current = null;
      setReady(false);
      setBasemapMissing(false);
    };
  }, []);

  /* --- Marcadores --------------------------------------------------------- */
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;

    const existing = markersRef.current;
    const seen = new Set<string>();

    for (const point of points) {
      seen.add(point.slug);
      let entry = existing.get(point.slug);

      if (!entry) {
        const el = document.createElement("button");
        el.type = "button";
        el.className = "map-marker-group";
        el.setAttribute("aria-label", `Selecionar ${point.name}`);

        const dot = document.createElement("span");
        dot.className = "map-marker";

        const name = document.createElement("span");
        name.className = "map-marker-name";
        name.textContent = point.name;

        el.append(dot, name);
        el.addEventListener("click", (event) => {
          event.stopPropagation();
          onSelectRef.current(point.slug);
        });

        const marker = new maplibregl.Marker({ element: el, anchor: "bottom" })
          .setLngLat([point.lon, point.lat])
          .addTo(map);

        entry = { marker, el };
        existing.set(point.slug, entry);
      }

      const dot = entry.el.querySelector<HTMLElement>(".map-marker");
      if (dot) {
        dot.style.background =
          point.band === "indisponivel" ? "#64748b" : scoreColor(point.score);
        dot.textContent = point.band === "indisponivel" ? "—" : formatScore(point.score);
      }
      entry.el.title = `${point.name} — ${
        point.band === "indisponivel" ? "sem dados" : `${formatScore(point.score)}/10`
      }`;
    }

    for (const [slug, entry] of existing) {
      if (!seen.has(slug)) {
        entry.marker.remove();
        existing.delete(slug);
      }
    }

    if (points.length > 0) {
      const bounds = new maplibregl.LngLatBounds();
      for (const point of points) bounds.extend([point.lon, point.lat]);
      map.fitBounds(bounds, {
        padding: { top: 80, bottom: 80, left: 80, right: 80 },
        maxZoom: 10.5,
        duration: 0,
      });
    }
  }, [points, ready]);

  /* --- Seleção ------------------------------------------------------------ */
  useEffect(() => {
    if (!ready) return;

    for (const [slug, entry] of markersRef.current) {
      entry.el.dataset.selected = slug === selectedSlug ? "true" : "false";
    }

    const map = mapRef.current;
    const changed = previousSelection.current !== selectedSlug;
    previousSelection.current = selectedSlug;

    if (!map || !changed || selectedSlug === null) return;

    const point = points.find((candidate) => candidate.slug === selectedSlug);
    if (!point) return;

    const reduceMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const target: [number, number] = [point.lon, point.lat];
    if (reduceMotion) {
      map.jumpTo({ center: target });
    } else {
      map.flyTo({ center: target, zoom: Math.max(map.getZoom(), 9.4), duration: 900, essential: true });
    }
  }, [selectedSlug, ready, points]);

  return (
    <div className={className}>
      <div className="relative h-full w-full overflow-hidden rounded-[var(--radius-card)] border border-white/20 bg-[#0b1830]">
        <div ref={containerRef} className="h-full w-full" />

        {failed ? (
          <div className="absolute inset-0 flex items-center justify-center bg-[#0b1830]/95 p-6 text-center">
            <p className="max-w-sm text-sm leading-relaxed text-white/70">
              Não foi possível iniciar o mapa neste dispositivo — o browser não
              disponibilizou aceleração gráfica. A lista de spots ao lado tem a
              mesma informação.
            </p>
          </div>
        ) : null}

        {basemapMissing && !failed ? (
          <div className="pointer-events-none absolute top-3 left-3 flex max-w-sm items-start gap-2 rounded-[var(--radius-tile)] border border-amber-300/45 bg-[rgba(6,14,30,0.92)] px-3 py-2.5 text-xs leading-relaxed text-amber-200 backdrop-blur-md">
            <span className="mt-0.5 shrink-0">
              <IconAlert size={14} />
            </span>
            <p>
              A cartografia de base não está a carregar — os tiles da CARTO não
              chegaram. As praias continuam nas posições corretas e a lista ao
              lado tem a mesma informação; falta apenas o mapa de fundo.
            </p>
          </div>
        ) : null}

        {!ready && !failed ? (
          <div className="absolute inset-0 flex items-center justify-center bg-[#0b1830]/95">
            <div className="flex flex-col items-center gap-3">
              <span className="skeleton h-11 w-11 rounded-full" />
              <p className="text-xs tracking-wide text-white/50 uppercase">
                A carregar o mapa…
              </p>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
