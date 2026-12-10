// Instalação do app na tela inicial (PWA).
// - Android/Chrome: o navegador avisa que dá para instalar (evento
//   "beforeinstallprompt"). Guardamos o aviso (o script do <head> pega ele
//   cedo) e mostramos nosso próprio botão "Instalar".
// - iPhone: não tem esse aviso; mostramos o passo a passo do Safari.
// - Já instalado (abrindo pelo ícone): não mostramos nada.

type AvisoInstalar = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
type JanelaComAviso = Window & { __instalar?: AvisoInstalar | null };

export type SituacaoInstalar = "carregando" | "pode" | "iphone" | "instalado" | "indisponivel";

const ouvintes = new Set<() => void>();
let situacao: SituacaoInstalar = "carregando";

function calcular(): SituacaoInstalar {
  const janela = window as JanelaComAviso;
  const instalado =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  if (instalado) return "instalado";
  if (janela.__instalar) return "pode";
  if (/iphone|ipad|ipod/i.test(navigator.userAgent)) return "iphone";
  return "indisponivel";
}

function atualizar() {
  situacao = calcular();
  ouvintes.forEach((f) => f());
}

if (typeof window !== "undefined") {
  window.addEventListener("instalar-pronto", atualizar);
  window.addEventListener("appinstalled", () => {
    (window as JanelaComAviso).__instalar = null;
    atualizar();
  });
}

export function assinarInstalar(f: () => void) {
  ouvintes.add(f);
  if (situacao === "carregando") atualizar();
  return () => {
    ouvintes.delete(f);
  };
}

export const situacaoInstalar = () => situacao;

// Abre a janela de instalação do próprio navegador (Android/Chrome)
export async function instalarAgora(): Promise<boolean> {
  const aviso = (window as JanelaComAviso).__instalar;
  if (!aviso) return false;
  await aviso.prompt();
  const { outcome } = await aviso.userChoice;
  (window as JanelaComAviso).__instalar = null; // o aviso só pode ser usado 1 vez
  atualizar();
  return outcome === "accepted";
}
