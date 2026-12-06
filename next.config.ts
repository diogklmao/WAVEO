import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Acesso ao servidor de desenvolvimento a partir da rede local (por exemplo,
  // para testar no telemóvel) é um pedido cross-origin para os recursos de
  // `/_next/*`. Sem esta lista, o Next avisa e deixará de o permitir.
  allowedDevOrigins: ["192.168.102.1", "*.local"],
  experimental: {
    cpus: 2,
    // O Router Cache do cliente guarda a página durante este tempo. Sem isto,
    // cada clique numa praia voltava a pedir e a renderizar a página inteira no
    // servidor. Os dados em si já só mudam a cada 15 minutos, pelo que 60
    // segundos de cache não mostram nada que não estivesse já desatualizado.
    staleTimes: { dynamic: 60, static: 300 },
  },
  // A verificação de tipos faz parte do build. O ESLint é executado
  // separadamente através de `npm run lint`.
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: false,
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;
