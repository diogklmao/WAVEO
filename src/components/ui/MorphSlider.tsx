"use client";

// Adaptado do MorphSlider de David Haz (React Bits). /licenses/react-bits-flip-card.md
import Image, { getImageProps } from "next/image";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type SyntheticEvent } from "react";
import { preload } from "react-dom";
import { lightDevice, spotMotion, whileVisible } from "./spot-motion";
import type { MorphRequest, MorphResponse } from "./morph-renderer";

const sizes = "(max-width: 700px) 100vw, (max-width: 1388px) 48vw, (max-width: 1852px) 45vw, 832px";

// Antecipar apenas a praia escolhida, com a mesma resolução do <Image>.
export function preloadSpotPhoto(slug: string) {
  const { props } = getImageProps({ src: `/img/spots/${slug}.webp`, alt: "", fill: true, sizes });
  preload(props.src, { as: "image", imageSrcSet: props.srcSet, imageSizes: sizes });
}

type Frame = { current: string; previous?: string };

export function MorphSlider({ slug, alt }: { slug: string; alt: string }) {
  const [{ current, previous }, setFrame] = useState<Frame>({ current: slug });
  const canvas = useRef<HTMLCanvasElement>(null);
  const renderer = useRef<Worker | null | undefined>(undefined);
  const sequence = useRef(0);
  const outgoing = useRef<HTMLImageElement>(null);
  const active = useRef<HTMLImageElement>(null);
  const [failed, setFailed] = useState<string>();

  useEffect(() => {
    const layer = canvas.current;
    return () => {
      // O router pode ocultar e reativar a mesma árvore durante a navegação.
      // Perder o contexto aqui inutilizaria o canvas nas próximas trocas.
      if (layer?.isConnected) return;
      renderer.current?.terminate();
      renderer.current = undefined;
    };
  }, []);

  // Next/Image entrega onLoad depois de decode() e descarta nós desmontados.
  const ready = (event: SyntheticEvent<HTMLImageElement>) => {
    const image = event.currentTarget;
    if (image.dataset.photo !== slug || !image.naturalWidth) return;
    if (failed === slug) setFailed(undefined);
    if (slug !== current) {
      const fading = outgoing.current;
      const keepOutgoing = fading?.hasAttribute("data-dissolve") && Number(getComputedStyle(fading).opacity) > .5;
      const visible = keepOutgoing ? previous : current;
      setFrame({ current: slug, previous: active.current?.naturalWidth ? visible : undefined });
    }
  };
  const unavailable = useCallback((event: SyntheticEvent<HTMLImageElement>) => {
    setFailed(event.currentTarget.dataset.photo);
  }, []);

  // Uma inversão pode reutilizar a fotografia de saída já descodificada.
  useLayoutEffect(() => {
    if (slug === previous) setFrame({ current: slug, previous: current });
  }, [slug, previous, current]);

  useLayoutEffect(() => {
    const layer = canvas.current;
    const from = outgoing.current;
    const to = active.current;
    if (!previous || !layer || !from || !to) {
      if (layer) layer.style.visibility = "hidden";
      renderer.current?.postMessage({ type: "clear" } satisfies MorphRequest);
      return;
    }
    let stopped = false;
    let startup: number | undefined;
    const id = ++sequence.current;
    const finish = () => {
      if (!stopped) setFrame((value) => value.current === current ? { current } : value);
    };
    const unwatch = whileVisible(to, finish);
    if (!unwatch) {
      finish();
      return;
    }
    const coldStart = renderer.current === undefined;
    const dissolve = (late = false) => {
      if (stopped || from.hasAttribute("data-dissolve")) return;
      clearTimeout(startup);
      layer.style.visibility = "hidden";
      if (late && coldStart && renderer.current) {
        // Um primeiro download lento não deve desativar as próximas trocas.
        renderer.current.onmessage = null;
        renderer.current.postMessage({ type: "clear" } satisfies MorphRequest);
      } else {
        renderer.current?.terminate();
        renderer.current = null;
      }
      const duration = late ? spotMotion.photo / 2 : spotMotion.photo;
      from.style.setProperty("--photo-duration", `${duration}ms`);
      from.dataset.dissolve = "";
      from.addEventListener("animationend", finish);
    };
    const play = async () => {
      if (lightDevice() || renderer.current === null || !layer.transferControlToOffscreen ||
          !window.Worker || !window.createImageBitmap) return dissolve();
      if (renderer.current === undefined) {
        const surface = layer.transferControlToOffscreen();
        renderer.current = new Worker(new URL("./morph-renderer.ts", import.meta.url));
        renderer.current.postMessage({ type: "init", canvas: surface } satisfies MorphRequest, [surface]);
      }
      const worker = renderer.current;
      // Se o módulo ou a GPU demorarem a arrancar, a foto já está pronta para CSS.
      startup = window.setTimeout(() => dissolve(true), spotMotion.photo / 2);
      worker.onerror = () => dissolve();
      worker.onmessage = ({ data }: MessageEvent<MorphResponse>) => {
        if (stopped || data.id !== id) return;
        clearTimeout(startup);
        if (data.type === "finished") finish();
        else if (data.type === "fallback") dissolve();
        else layer.style.visibility = "visible";
      };
      const [a, b] = await Promise.allSettled([createImageBitmap(from), createImageBitmap(to)]);
      if (stopped || renderer.current !== worker || from.hasAttribute("data-dissolve") ||
          a.status !== "fulfilled" || b.status !== "fulfilled") {
        if (a.status === "fulfilled") a.value.close();
        if (b.status === "fulfilled") b.value.close();
        return dissolve();
      }
      const { width, height } = layer.getBoundingClientRect();
      worker.postMessage({
        type: "play", id, from: a.value, to: b.value, width, height, dpr: devicePixelRatio,
        fromPosition: getComputedStyle(from).objectPosition, toPosition: getComputedStyle(to).objectPosition,
        intensity: spotMotion.refraction, duration: spotMotion.photo,
      } satisfies MorphRequest, [a.value, b.value]);
    };
    window.addEventListener("resize", finish);
    void play().catch(() => dissolve());
    return () => {
      stopped = true;
      clearTimeout(startup);
      unwatch();
      const worker = renderer.current;
      if (worker) {
        worker.onmessage = worker.onerror = null;
        worker.postMessage({ type: "pause" } satisfies MorphRequest);
      }
      from.removeEventListener("animationend", finish);
      delete from.dataset.dissolve;
      from.style.removeProperty("--photo-duration");
      window.removeEventListener("resize", finish);
    };
  }, [current, previous]);

  const pending = slug !== current && slug !== previous;
  return (
    <>
      {[current, previous, pending ? slug : undefined].map((id) => {
        if (!id) return null;
        const waiting = id !== current && id !== previous;
        return (
          <Image
            key={id}
            ref={waiting ? undefined : id === current ? active : outgoing}
            data-photo={id}
            src={`/img/spots/${id}.webp`}
            alt={id === slug && failed !== slug ? alt : ""}
            fill
            priority={id === slug}
            sizes={sizes}
            style={{ opacity: waiting || failed === slug ? 0 : 1 }}
            onError={unavailable}
            onLoad={ready}
          />
        );
      })}
      <canvas ref={canvas} className="spot-morph" aria-hidden="true" />
      {failed === slug && <span className="spot-photo-error">Fotografia indisponível</span>}
    </>
  );
}
