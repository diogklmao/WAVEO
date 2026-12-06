"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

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

  const index = NAV.findIndex(({ href }) => isActive(pathname, href));

  return (
    <nav
      aria-label="Navegação principal"
      className="site-navigation glass glass-panel"
    >
      <ul className="nav-links" style={{ "--active-tab": index } as React.CSSProperties} data-active={index >= 0}>
        {NAV.map(({ href, label }, tabIndex) => {
          const active = tabIndex === index;
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className="nav-link"
              >
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
