import type { NextConfig } from "next";

// Configuração do Next.js.
// Deixamos o modelo de cache "clássico" (sem cacheComponents): todas as
// telas que dependem do usuário logado são geradas na hora, o que é mais
// simples de manter e evita mostrar dados de um usuário para outro.
const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // Guarda no celular, por 30 s, as telas já abertas: voltar para uma aba
  // (Agenda ⇄ Buscar ⇄ Perfil) fica instantâneo. Qualquer alteração (salvar
  // show, bloquear dia…) limpa esse cache na hora.
  experimental: {
    staleTimes: { dynamic: 30 },
  },
  // Cabeçalhos de segurança básicos em todas as páginas
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
