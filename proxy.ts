// Proxy do Next.js (antigo "middleware"): roda antes das páginas.
import type { NextRequest } from "next/server";
import { atualizarSessao } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  return atualizarSessao(request);
}

export const config = {
  // Não roda em arquivos estáticos (imagens, ícones, sons gravados, CSS, JS,
  // service worker e a página "sem conexão")
  matcher: [
    "/((?!_next/static|_next/image|manifest.webmanifest|sw.js|offline.html|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|mp3)$).*)",
  ],
};
