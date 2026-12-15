"use client";

// React Bits SpecularButton, David Haz. /licenses/react-bits-flip-card.md
import Link from "next/link";
import { useEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { cx } from "./Surface";
import { spotMotion, whileVisible } from "./spot-motion";
import "./specular-button.css";

// Parametrização do perímetro arredondado do original. O reflexo percorre
// a aresta pelo caminho mais curto, mesmo quando passa pela origem.
const wrap = (value: number) => value - Math.floor(value);

function loopPosition(x: number, y: number, halfX: number, halfY: number, r: number) {
  const innerX = halfX - r;
  const innerY = halfY - r;
  const arc = (Math.PI / 2) * r;
  const quarter = innerX + innerY + arc;
  const ax = Math.abs(x);
  const ay = Math.abs(y);
  const qx = ax - innerX;
  const qy = ay - innerY;
  let s;
  if (qx > 0 && qy > 0) s = innerY + Math.atan2(qy, qx) * r;
  else if (qx > qy) s = Math.min(ay, innerY);
  else s = innerY + arc + innerX - Math.min(ax, innerX);
  if (x < 0) s = y >= 0 ? 2 * quarter - s : 2 * quarter + s;
  else if (y < 0) s = 4 * quarter - s;
  return wrap(s / Math.max(4 * quarter, 0.0001));
}

function rimPoint(position: number, halfX: number, halfY: number, r: number) {
  const innerX = halfX - r;
  const innerY = halfY - r;
  const arc = (Math.PI / 2) * r;
  const quarter = innerX + innerY + arc;
  let s = wrap(position) * 4 * quarter;
  let signX = 1;
  let signY = 1;
  if (s > 3 * quarter) {
    s = 4 * quarter - s;
    signY = -1;
  } else if (s > 2 * quarter) {
    s -= 2 * quarter;
    signX = -1;
    signY = -1;
  } else if (s > quarter) {
    s = 2 * quarter - s;
    signX = -1;
  }
  let x = innerX - (s - innerY - arc);
  let y = halfY;
  if (s <= innerY) {
    x = halfX;
    y = s;
  } else if (s <= innerY + arc) {
    const angle = (s - innerY) / Math.max(r, 0.0001);
    x = innerX + Math.cos(angle) * r;
    y = innerY + Math.sin(angle) * r;
  }
  return { x: x * signX, y: y * signY };
}

type Props =
  | { href: string; className?: string; children: ReactNode }
  | (ButtonHTMLAttributes<HTMLButtonElement> & { loading?: boolean });

export function SpecularButton(props: Props) {
  const rim = useRef<HTMLSpanElement>(null);
  const inactive = !("href" in props) && (props.disabled || props.loading);

  useEffect(() => {
    const light = rim.current;
    const button = light?.parentElement;
    if (!light || !button || inactive) return;
    const pointer = matchMedia("(any-hover: hover) and (any-pointer: fine)");
    const solid = matchMedia("(forced-colors: active), (prefers-contrast: more), (prefers-reduced-transparency: reduce)");
    let unwatch: (() => void) | null = null;
    let frame = 0;
    let last = 0;
    let spot = 0;
    let target = 0;
    let halfX = 0;
    let halfY = 0;
    let radius = 0;
    const press = (event: PointerEvent) => {
      if (event.pointerType === "touch") button.dataset.touch = "";
    };
    const release = () => { delete button.dataset.touch; };
    const reset = () => {
      release();
      unwatch?.();
      unwatch = null;
      cancelAnimationFrame(frame);
      frame = last = 0;
      light.removeAttribute("data-lit");
    };
    const draw = (now: number) => {
      const dt = last ? Math.min(50, now - last) : 16;
      last = now;
      let distance = target - spot;
      distance -= Math.round(distance);
      spot = wrap(spot + distance * (1 - Math.exp(-dt * spotMotion.reflection)));
      const point = rimPoint(spot, halfX, halfY, radius);
      light.style.setProperty("--shine-x", `${halfX + point.x}px`);
      light.style.setProperty("--shine-y", `${halfY - point.y}px`);
      light.dataset.lit = "";
      frame = Math.abs(distance) > .001 ? requestAnimationFrame(draw) : 0;
    };
    const aim = (event: PointerEvent) => {
      if (event.pointerType === "touch" || !pointer.matches || solid.matches) return;
      if (!unwatch) {
        unwatch = whileVisible(button, reset);
        if (!unwatch) return;
        halfX = button.offsetWidth / 2;
        halfY = button.offsetHeight / 2;
        radius = Math.min(halfX, halfY, parseFloat(getComputedStyle(button).borderTopLeftRadius));
      }
      const rect = button.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width * 2 - 1) * halfX;
      const y = (1 - (event.clientY - rect.top) / rect.height * 2) * halfY;
      target = loopPosition(x, y, halfX, halfY, radius);
      if (!last) spot = target;
      if (!frame) frame = requestAnimationFrame(draw);
    };
    button.addEventListener("pointerdown", press);
    button.addEventListener("pointerup", release);
    button.addEventListener("pointermove", aim);
    button.addEventListener("pointerleave", reset);
    button.addEventListener("pointercancel", reset);
    solid.addEventListener("change", reset);
    return () => {
      reset();
      button.removeEventListener("pointerdown", press);
      button.removeEventListener("pointerup", release);
      button.removeEventListener("pointermove", aim);
      button.removeEventListener("pointerleave", reset);
      button.removeEventListener("pointercancel", reset);
      solid.removeEventListener("change", reset);
    };
  }, [inactive]);

  const className = cx(
    "specular-button shadow-[0px_2px_3px_-1px_rgba(0,0,0,0.1),0px_1px_0px_0px_rgba(25,28,33,0.02),0px_0px_0px_1px_rgba(25,28,33,0.08)]",
    props.className,
  );
  const content = <>{props.children}<span ref={rim} aria-hidden="true" className="specular-light" /></>;
  if ("href" in props) {
    return props.href.startsWith("#")
      ? <a href={props.href} className={className}>{content}</a>
      : <Link href={props.href} className={className}>{content}</Link>;
  }
  const { loading, type = "button", ...attributes } = props;
  return (
    <button {...attributes} className={className} type={type} disabled={inactive} aria-busy={loading ?? props["aria-busy"]}>
      {content}
    </button>
  );
}
