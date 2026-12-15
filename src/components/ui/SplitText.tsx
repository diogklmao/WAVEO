"use client";

// React Bits SplitText (rise, chars, mask), David Haz. /licenses/react-bits-flip-card.md
import { useLayoutEffect, useRef } from "react";
import { spotMotion, whileVisible } from "./spot-motion";

export function SplitText({ text }: { text: string }) {
  const heading = useRef<HTMLHeadingElement>(null);
  const completedText = useRef(text);

  useLayoutEffect(() => {
    const el = heading.current;
    if (!el || completedText.current === text) return;
    completedText.current = text;
    const label = el.firstElementChild as HTMLElement;
    const node = label.firstChild;
    if (!node || document.fonts.status !== "loaded" || !el.animate) return;

    const pieces = document.createElement("span");
    pieces.setAttribute("aria-hidden", "true");
    pieces.className = "split-text-pieces";
    const animations: Animation[] = [];
    const finish = () => {
      unwatch?.();
      window.removeEventListener("resize", finish);
      for (const animation of animations) animation.cancel();
      pieces.remove();
      label.style.removeProperty("opacity");
    };
    const unwatch = whileVisible(el, finish);
    if (!unwatch) return;

    // O texto original continua a definir o balanço das linhas e o kerning.
    // Mede tudo antes de inserir uma única camada temporária, fora do fluxo.
    const bounds = el.getBoundingClientRect();
    const lineHeight = parseFloat(getComputedStyle(el).lineHeight);
    const range = document.createRange();
    let index = 0;
    for (const char of text) {
      range.setStart(node, index);
      index += char.length;
      if (!char.trim()) continue;
      range.setEnd(node, index);
      const rect = range.getBoundingClientRect();
      const piece = document.createElement("span");
      piece.dataset.letter = char;
      piece.style.left = `${rect.left - bounds.left}px`;
      piece.style.top = `${Math.round((rect.top - bounds.top) / lineHeight) * lineHeight}px`;
      pieces.append(piece);
    }
    if (!pieces.childElementCount) return finish();
    el.append(pieces);
    label.style.opacity = "0";
    window.addEventListener("resize", finish);
    const stagger = Math.min(spotMotion.stagger, 150 / pieces.childElementCount);
    for (const [i, piece] of Array.from(pieces.children).entries()) {
      animations.push(piece.animate([
        { transform: `translateY(${spotMotion.rise})`, opacity: 0, clipPath: "inset(-30% -36% 48%)" },
        { transform: "translateY(0)", opacity: 1, clipPath: "inset(-30% -36% -30%)" },
      ], {
        duration: spotMotion.letter, delay: i * stagger, easing: spotMotion.easeOut, fill: "both",
      }));
    }
    animations[animations.length - 1]!.onfinish = finish;
    return finish;
  }, [text]);

  return <h1 id="praia" ref={heading}><span>{text}</span></h1>;
}
