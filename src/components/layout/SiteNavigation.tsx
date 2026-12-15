"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useId, type CSSProperties } from "react";
import { StaggeredMenu } from "./StaggeredMenu";
import { Waterline } from "@/components/ui/Waterline";

const NAV = [
  { href: "/", label: "Previsão" },
  { href: "/spots", label: "Praias" },
  { href: "/mapa", label: "Mapa" },
  { href: "/favoritos", label: "Favoritos" },
  { href: "/conta", label: "Conta" },
  { href: "/sobre", label: "Sobre" },
] as const;

function isActive(pathname: string, href: string): boolean {
  if (href === "/conta" && ["/entrar", "/registar", "/recuperar"].includes(pathname)) return true;
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SiteNavigation() {
  const pathname = usePathname();
  const refractionId = useId();

  const index = NAV.findIndex(({ href }) => isActive(pathname, href));

  return (
    <>
      <StaggeredMenu items={NAV} active={index} />
      <nav
        aria-label="Navegação principal"
        className="site-navigation glass glass-panel"
        style={{ "--waterline-refraction": `url("#${refractionId}")` } as CSSProperties}
      >
        <svg width="0" height="0" aria-hidden="true" className="absolute pointer-events-none">
          <defs>
            <filter id={refractionId} colorInterpolationFilters="sRGB">
              <feTurbulence type="fractalNoise" baseFrequency=".025 .12" numOctaves="1" result="water" />
              <feDisplacementMap in="SourceGraphic" in2="water" scale="4" xChannelSelector="R" yChannelSelector="G" />
            </filter>
          </defs>
        </svg>
        <div className="waterline-track" style={{ "--active-tab": index, "--tab-count": NAV.length } as CSSProperties} data-selection={index}>
          <Waterline />
          <ul className="nav-links">
            {NAV.map(({ href, label }, tabIndex) => {
              const active = tabIndex === index;
              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className="nav-link"
                  >
                    <span>{label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </nav>
    </>
  );
}
