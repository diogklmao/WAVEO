"use client";

/**
 * WAVEO — navegação móvel.
 *
 * A barra lateral só existe em ecrãs grandes; aqui fica a navegação para o
 * telemóvel, como barra inferior fixa ao estilo de app nativa. São as mesmas
 * rotas da barra lateral, com o mesmo critério de rota ativa, e se a
 * página for aberta num desktop esta barra não é renderizada.
 */

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  IconHeart,
  IconHome,
  IconInfo,
  IconMap,
  IconMapPin,
  IconUser,
} from "@/components/icons";
import { cx } from "@/components/ui/Surface";

const NAV = [
  { href: "/", label: "Início", Icon: IconHome },
  { href: "/spots", label: "Spots", Icon: IconMapPin },
  { href: "/mapa", label: "Mapa", Icon: IconMap },
  { href: "/favoritos", label: "Favoritos", Icon: IconHeart },
  { href: "/conta", label: "Conta", Icon: IconUser },
  { href: "/sobre", label: "Sobre", Icon: IconInfo },
] as const;

function isActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function MobileNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navegação principal"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-white/15 lg:hidden"
      style={{
        background:
          "linear-gradient(180deg, rgba(16, 26, 52, 0.82), rgba(10, 18, 38, 0.9))",
        backdropFilter: "blur(18px) saturate(125%)",
        WebkitBackdropFilter: "blur(18px) saturate(125%)",
        paddingBottom: "env(safe-area-inset-bottom)",
      }}
    >
      <ul className="mx-auto grid w-full max-w-lg grid-cols-6 px-2 pt-1.5">
        {NAV.map(({ href, label, Icon }) => {
          const active = isActive(pathname, href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cx(
                  "flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl text-[0.625rem] font-semibold tracking-wide transition-colors",
                  active ? "text-white" : "text-white/60 hover:text-white/90",
                )}
              >
                <span
                  className={cx(
                    "grid h-7 w-12 place-items-center rounded-full transition-colors",
                    active ? "bg-white text-mist-50" : "bg-transparent",
                  )}
                >
                  <Icon size={19} />
                </span>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
