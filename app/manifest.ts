import type { MetadataRoute } from "next";

// Permite "instalar" o site no celular como se fosse um app (PWA)
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Tá Livre? — agenda e substitutos para músicos",
    short_name: "Tá Livre?",
    description: "Sua agenda de shows e os músicos livres da região.",
    start_url: "/agenda",
    display: "standalone",
    background_color: "#0f0d0b",
    theme_color: "#0f0d0b",
    lang: "pt-BR",
    icons: [
      { src: "/icone-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icone-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icone-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
