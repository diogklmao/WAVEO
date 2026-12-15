"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { IconClose, IconMenu } from "@/components/icons";
import { Wordmark } from "./Wordmark";
import "./staggered-menu.css";

// React Bits StaggeredMenu · David Haz · /licenses/react-bits-flip-card.md
export function StaggeredMenu({ items, active }: {
  items: readonly { label: string; href: string }[];
  active: number;
}) {
  const id = useId();
  const panel = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const desktop = matchMedia("(min-width: 1024px)");
    const close = () => panel.current?.close();
    desktop.addEventListener("change", close);
    window.addEventListener("popstate", close);
    return () => {
      desktop.removeEventListener("change", close);
      window.removeEventListener("popstate", close);
    };
  }, [open]);

  return (
    <>
      <button type="button" className="menu-trigger" aria-expanded={open} aria-haspopup="dialog" aria-controls={id}
        onClick={(event) => {
          event.currentTarget.focus({ preventScroll: true });
          panel.current?.showModal();
          setOpen(true);
        }}>
        <IconMenu size={20} /> Menu
      </button>
      <dialog ref={panel} id={id} className="surf-menu" aria-label="Menu principal"
        onClose={() => setOpen(false)} onClick={event => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}>
        <div className="surf-menu-panel">
          <div className="surf-menu-heading">
            <Wordmark />
            <button type="button" aria-label="Fechar menu" onClick={() => panel.current?.close()}><IconClose size={23} /></button>
          </div>
          <nav aria-label="Navegação principal">
            <ul>
              {items.map(({ href, label }, index) => (
                <li key={href} style={{ "--order": index } as CSSProperties}>
                  <Link href={href} aria-current={index === active ? "page" : undefined}
                    onNavigate={() => panel.current?.close()}>{label}</Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </dialog>
    </>
  );
}
