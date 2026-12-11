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

// ---------------------------------------------------------------------
// iPhone: a Apple não deixa nenhum site instalar sozinho. O jeito é pelo
// menu do navegador — e o caminho muda conforme o navegador e a versão.
//  - "safari-novo": Safari do iOS 26+ (Compartilhar fica dentro do •••)
//  - "safari":      Safari até o iOS 18 (Compartilhar ↑ na barra)
//  - "chrome":      Chrome no iPhone (Compartilhar ↑ na barra de endereço)
//  - "dentro-app":  aberto de dentro do Instagram/WhatsApp/Facebook… (não
//                   instala daí: precisa abrir no Safari primeiro)
//  - "outro":       Firefox, Edge etc.
// ---------------------------------------------------------------------
export type NavegadorIphone = "safari-novo" | "safari" | "chrome" | "dentro-app" | "outro";

export function navegadorIphone(): NavegadorIphone {
  const ua = navigator.userAgent;
  if (/FBAN|FBAV|Instagram|WhatsApp|Line\/|GSA\/|TikTok|Twitter|LinkedInApp/i.test(ua)) return "dentro-app";
  if (/CriOS/i.test(ua)) return "chrome";
  if (/FxiOS|EdgiOS|OPiOS|YaBrowser|DuckDuckGo/i.test(ua)) return "outro";
  // O Safari 26 mantém "iOS 18" no texto do navegador, mas a versão do
  // Safari ("Version/26") é a verdadeira
  const versao = Number(ua.match(/Version\/(\d+)/)?.[1] ?? 0);
  if (/Safari/i.test(ua) && versao >= 26) return "safari-novo";
  if (/Safari/i.test(ua) && versao > 0) return "safari";
  return "dentro-app"; // sem "Safari" no texto = navegador embutido em outro app
}
