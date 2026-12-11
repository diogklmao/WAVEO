import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { FavouritesSyncRunner } from "@/components/auth/FavouritesSyncRunner";
import { SessionProvider } from "@/components/auth/session-provider";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { getSessionProfile } from "@/lib/supabase/session";
import "./globals.css";
import "./field-guide.css";

export const metadata: Metadata = {
  title: {
    default: "WAVEO",
    template: "%s · WAVEO",
  },
  description:
    "Previsão de surf para as principais praias de Portugal: altura e período de ondulação, vento, maré e uma pontuação transparente que diz se vale a pena ir agora e qual a melhor janela do dia.",
  applicationName: "WAVEO",
  icons: { icon: { url: "/img/waveo.svg", type: "image/svg+xml", sizes: "any" } },
  keywords: [
    "surf",
    "previsão de ondas",
    "Portugal",
    "ondulação",
    "maré",
    "vento",
    "Matosinhos",
    "Peniche",
    "Ericeira",
  ],
  authors: [{ name: "WAVEO" }],
  openGraph: {
    title: "WAVEO — Previsão de ondas em Portugal",
    description:
      "Condições de surf, hora a hora, para as principais praias de Portugal continental.",
    locale: "pt_PT",
    type: "website",
    siteName: "WAVEO",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#211c3b",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  // Uma leitura de sessão por renderização, partilhada via contexto com os
  // componentes cliente (cabeçalho, favoritos) e com as páginas através de
  // `cache()`. Sem Supabase configurado ou sem sessão, tudo funciona em modo
  // convidado.
  const session = await getSessionProfile();

  return (
    <html lang="pt-PT">
      <head>
        <link rel="preload" href="/fonts/barlowcondensed-800.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/fonts/barlow-600.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      </head>
      <body className="min-h-dvh antialiased">
        <SessionProvider
          key={session.userId ?? "guest"}
          userId={session.userId}
          email={session.email}
          displayName={session.displayName}
          avatarUrl={session.avatarUrl}
        >
          <a
            href="#conteudo"
            className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-[80] focus:rounded-lg focus:border focus:border-cyan-300/60 focus:bg-[#0e1e3a] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
          >
            Saltar para o conteúdo
          </a>

          <div className="flex min-h-dvh flex-col">
            <SiteHeader />
            <div className="flex min-w-0 flex-1">
              <main
                id="conteudo"
                tabIndex={-1}
                className="mx-auto w-full min-w-0 max-w-[1440px] flex-1 px-4 py-3 sm:px-8 sm:py-5 xl:px-14"
              >
                <FavouritesSyncRunner />
                {children}
              </main>
            </div>
            <SiteFooter />
          </div>
        </SessionProvider>
      </body>
    </html>
  );
}
