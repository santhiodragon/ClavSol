// Sinais de experiência e confiança do músico:
//  • "Toca há X anos" (ano em que começou)
//  • vídeos tocando (links)
//  • selo: "Novo no app" até o 1º trabalho confirmado; depois
//    "N trabalhos confirmados" (quem chamou e quem tocou confirmaram no
//    "Deu certo?" — só conta com os dois lados dizendo que sim)

import { hojeSP } from "@/lib/datas";

export const ANO_MINIMO = 1940;
export const MAX_VIDEOS = 3;

export function anoAtualSP() {
  return Number(hojeSP().slice(0, 4));
}

export function textoExperiencia(tocaDesde: number | null): string | null {
  if (!tocaDesde) return null;
  const anos = anoAtualSP() - tocaDesde;
  if (anos <= 0) return "Começou a tocar este ano";
  return anos === 1 ? "Toca há 1 ano" : `Toca há ${anos} anos`;
}

export type Selo = { texto: string; novo: boolean };

export function seloReputacao(trabalhos: number): Selo {
  if (trabalhos <= 0) return { texto: "Novo no app", novo: true };
  const rotulo = trabalhos === 1 ? "trabalho confirmado" : "trabalhos confirmados";
  return { texto: `${trabalhos} ${rotulo} pelo app`, novo: false };
}

// Sites de vídeo/música aceitos (evita link estranho no perfil dos outros)
const PLATAFORMAS: [RegExp, string][] = [
  [/(^|\.)youtube\.com$|(^|\.)youtu\.be$/, "YouTube"],
  [/(^|\.)instagram\.com$/, "Instagram"],
  [/(^|\.)tiktok\.com$/, "TikTok"],
  [/(^|\.)facebook\.com$|(^|\.)fb\.watch$/, "Facebook"],
  [/(^|\.)vimeo\.com$/, "Vimeo"],
  [/(^|\.)spotify\.com$/, "Spotify"],
  [/(^|\.)soundcloud\.com$/, "SoundCloud"],
  [/^drive\.google\.com$/, "Google Drive"],
];

export function nomePlataforma(link: string): string {
  try {
    const host = new URL(link).hostname.toLowerCase();
    return PLATAFORMAS.find(([padrao]) => padrao.test(host))?.[1] ?? "Vídeo";
  } catch {
    return "Vídeo";
  }
}

// Retorna o link limpo (https), "" se vazio, ou null se inválido/não aceito
export function normalizarVideo(valor: string): string | null {
  let texto = valor.trim();
  if (texto === "") return "";
  if (!/^https?:\/\//i.test(texto)) texto = `https://${texto}`;
  try {
    const url = new URL(texto);
    url.protocol = "https:";
    const host = url.hostname.toLowerCase();
    if (!PLATAFORMAS.some(([padrao]) => padrao.test(host))) return null;
    const final = url.toString();
    return final.length <= 300 && !/\s/.test(final) ? final : null;
  } catch {
    return null;
  }
}
