"use client";

// Adaptado do FlipCard de David Haz (React Bits). Licença em /licenses/react-bits-flip-card.md.
import { useEffect, useId, useRef, useState, useSyncExternalStore, type PointerEvent, type ReactNode } from "react";
import { animate, domAnimation, LazyMotion, useMotionTemplate, useMotionValue, useSpring, useTransform } from "motion/react";
import * as m from "motion/react-m";
import "./flip-card.css";

type Props = {
  front: ReactNode;
  back: ReactNode;
  label: string;
  axis?: "x" | "y";
  flipOnClick?: boolean;
  draggable?: boolean;
  tilt?: boolean;
  tiltMax?: number;
  glare?: boolean;
  glareOpacity?: number;
  hoverScale?: number;
  perspective?: number;
  stiffness?: number;
  damping?: number;
};

type Grip = {
  id: number;
  x: number;
  y: number;
  angle: number;
  span: number;
  moved: boolean;
  history: { angle: number; time: number }[];
};

const tiltSpring = { stiffness: 240, damping: 24, mass: 0.6 };
const liftSpring = { stiffness: 320, damping: 26 };
const motionPreference = typeof window === "undefined" ? null : window.matchMedia("(prefers-reduced-motion: reduce)");
function subscribeMotionPreference(listener: () => void) {
  motionPreference?.addEventListener("change", listener);
  return () => motionPreference?.removeEventListener("change", listener);
}
const prefersReducedMotion = () => motionPreference?.matches ?? true;
const serverReducedMotion = () => true;
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const isControl = (target: EventTarget | null) =>
  target instanceof Element && Boolean(target.closest("a, button, input, select, textarea, [contenteditable=true]"));

export default function FlipCard({
  front, back, label, axis = "y", flipOnClick = true, draggable = true,
  tilt = true, tiltMax = 6, glare = true, glareOpacity = 0.12,
  hoverScale = 1.02, perspective = 1200, stiffness = 170, damping = 24,
}: Props) {
  const [backShown, setBackShown] = useState(false);
  const detailsId = useId();
  const reduced = useSyncExternalStore(subscribeMotionPreference, prefersReducedMotion, serverReducedMotion);
  const toggle = useRef<HTMLButtonElement>(null);
  const grip = useRef<Grip | null>(null);
  const target = useRef(0);
  const skipClick = useRef(false);
  const turn = useMotionValue(0);
  const leanX = useSpring(0, tiltSpring);
  const leanY = useSpring(0, tiltSpring);
  const lift = useSpring(1, liftSpring);
  const sheen = useSpring(0, liftSpring);
  const lightX = useMotionValue(0);
  const lightY = useMotionValue(0);
  const reflection = useMotionTemplate`translate(${lightX}%, ${lightY}%)`;
  const facing = useTransform(turn, angle => Math.abs(Math.cos(angle * Math.PI / 180)));
  const spread = useTransform(facing, [0, 1], [0.12, 1]);
  const transform = useMotionTemplate`perspective(${perspective}px) scale(${lift}) rotateX(${leanX}deg) rotateY(${leanY}deg) rotate${axis.toUpperCase()}(${turn}deg)`;

  useEffect(() => () => turn.stop(), [turn]);
  useEffect(() => {
    if (reduced) {
      grip.current = null;
      turn.jump(target.current);
      leanX.jump(0);
      leanY.jump(0);
      lift.jump(1);
      sheen.jump(0);
    }
  }, [reduced, turn, leanX, leanY, lift, sheen]);

  function settle(angle: number, velocity = 0) {
    target.current = angle;
    if (reduced) turn.jump(angle);
    else animate(turn, angle, { type: "spring", stiffness, damping, velocity, restDelta: 0.05 });
    const next = Math.abs(angle / 180) % 2 === 1;
    if (next !== backShown && toggle.current?.parentElement?.contains(document.activeElement)) {
      toggle.current.focus({ preventScroll: true });
    }
    setBackShown(next);
  }

  function flip() {
    settle(target.current + (backShown ? -180 : 180));
  }

  function rest() {
    leanX.set(0);
    leanY.set(0);
    lift.set(1);
    sheen.set(0);
  }

  function press(event: PointerEvent<HTMLDivElement>) {
    skipClick.current = false;
    if (!draggable || reduced || !event.isPrimary || event.button !== 0 || isControl(event.target)) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    grip.current = {
      id: event.pointerId, x: event.clientX, y: event.clientY, angle: turn.get(),
      span: axis === "y" ? bounds.width : bounds.height, moved: false, history: [],
    };
  }

  function move(event: PointerEvent<HTMLDivElement>) {
    const drag = grip.current;
    if (drag && drag.id === event.pointerId) {
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      const delta = axis === "y" ? dx : -dy;
      if (!drag.moved) {
        const cross = axis === "y" ? dy : dx;
        const slop = event.pointerType === "touch" ? 8 : 4;
        if (Math.max(Math.abs(delta), Math.abs(cross)) < slop) return;
        skipClick.current = true;
        if (Math.abs(cross) > Math.abs(delta)) {
          grip.current = null;
          return;
        }
        event.currentTarget.setPointerCapture(event.pointerId);
        turn.stop();
        drag.angle = turn.get();
        drag.moved = true;
        rest();
      }
      const angle = drag.angle + 180 * delta / drag.span;
      turn.set(angle);
      const time = performance.now();
      drag.history = drag.history.filter(sample => time - sample.time <= 90);
      drag.history.push({ angle, time });
      return;
    }
    if (reduced || event.pointerType === "touch" || (!tilt && !glare)) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = clamp((event.clientX - rect.left) / rect.width, 0, 1) - 0.5;
    const y = clamp((event.clientY - rect.top) / rect.height, 0, 1) - 0.5;
    if (tilt) {
      leanX.set(-2 * y * tiltMax);
      leanY.set(2 * x * tiltMax);
    }
    if (glare) {
      lightX.set(x * 65);
      lightY.set(y * 65);
      sheen.set(glareOpacity);
    }
  }

  function release(event: PointerEvent<HTMLDivElement>, cancelled = false) {
    const drag = grip.current;
    if (!drag || drag.id !== event.pointerId) return;
    grip.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    if (event.pointerType === "touch" || !event.currentTarget.matches(":hover")) rest();
    if (!drag.moved) return;
    const first = drag.history[0];
    const last = drag.history.at(-1);
    const velocity = first && last && last.time > first.time && performance.now() - last.time < 60
      ? 1000 * (last.angle - first.angle) / (last.time - first.time) : 0;
    const projected = Math.round((turn.get() + velocity * 0.16) / 180) * 180;
    settle(cancelled ? target.current : clamp(projected, target.current - 180, target.current + 180), cancelled ? 0 : velocity);
  }

  const light = glare && <m.span aria-hidden="true" className="flip-card__glare" style={{ opacity: sheen, transform: reflection }} />;
  return (
    <div className="flip-card" data-axis={axis} data-back={backShown} data-draggable={draggable}
      onPointerDown={press} onPointerMove={move} onPointerUp={event => release(event)}
      onPointerCancel={event => release(event, true)}
      onLostPointerCapture={event => { if (event.target === event.currentTarget) release(event, true); }}
      onPointerEnter={event => { if (!reduced && event.pointerType !== "touch") lift.set(hoverScale); }}
      onPointerLeave={() => { if (!grip.current?.moved) { grip.current = null; rest(); } }}
      onClick={event => { if (flipOnClick && !skipClick.current && !isControl(event.target)) flip(); }}
      onDragStart={event => { if (!isControl(event.target)) event.preventDefault(); }}>
      <button ref={toggle} type="button" className="flip-card__toggle"
        aria-label={backShown ? `Voltar à frente do cartão de ${label}` : `Virar o cartão de ${label} para ver as condições`}
        aria-expanded={backShown} aria-controls={detailsId} onClick={flip}>
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M20 7v5h-5M4 17v-5h5M5 8a8 8 0 0 1 13-2l2 3M4 15l2 3a8 8 0 0 0 13-2" />
        </svg>
        <span>{backShown ? "Voltar" : "Virar"}</span>
      </button>
      <LazyMotion features={domAnimation} strict>
        <m.span aria-hidden="true" className="flip-card__shadow" style={axis === "y" ? { scaleX: spread, opacity: facing } : { scaleY: spread, opacity: facing }} />
        <m.div className="flip-card__rotor" style={{ transform }}>
          <div className="flip-card__face" inert={backShown} aria-hidden={backShown}>{front}{light}</div>
          <div id={detailsId} className="flip-card__face flip-card__reverse" inert={!backShown} aria-hidden={!backShown}>{back}{light}</div>
        </m.div>
      </LazyMotion>
    </div>
  );
}
