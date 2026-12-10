// Avisos no celular (Web Push) — parte que roda no navegador.
// Situações possíveis:
//  - "sem-suporte":  navegador não tem avisos
//  - "instalar":     iPhone fora do app instalado (o iOS só avisa com o app na tela inicial)
//  - "bloqueado":    a pessoa negou a permissão (só dá para liberar nos ajustes)
//  - "desligado" / "ligado"
import { removerInscricao, salvarInscricao } from "@/lib/acoesAvisos";

// Chave PÚBLICA dos avisos (a privada fica só no cofre do Supabase)
const CHAVE_PUBLICA = "BHNbMIBmnh2pTnwdQ1G4aP-_5fTjDi_Yd6yr9GmeTR-EB9M0M9SPUhxRU63dq1DC52fdehrbYhlmWG1fF5x6QlI";

export type SituacaoAvisos = "carregando" | "sem-suporte" | "instalar" | "bloqueado" | "desligado" | "ligado";

const ouvintes = new Set<() => void>();
let situacao: SituacaoAvisos = "carregando";
let calculando = false;

function definir(nova: SituacaoAvisos) {
  situacao = nova;
  ouvintes.forEach((f) => f());
}

async function calcular() {
  if (calculando) return;
  calculando = true;
  try {
    const temSuporte = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
    const iphone = /iphone|ipad|ipod/i.test(navigator.userAgent);
    const instalado =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (!temSuporte) return definir(iphone && !instalado ? "instalar" : "sem-suporte");
    if (Notification.permission === "denied") return definir("bloqueado");
    const registro = await navigator.serviceWorker.ready;
    const inscricao = await registro.pushManager.getSubscription();
    definir(inscricao && Notification.permission === "granted" ? "ligado" : "desligado");
  } catch {
    definir("sem-suporte");
  } finally {
    calculando = false;
  }
}

export function assinarAvisos(f: () => void) {
  ouvintes.add(f);
  if (situacao === "carregando") void calcular();
  return () => {
    ouvintes.delete(f);
  };
}
export const situacaoAvisos = () => situacao;

function chaveEmBytes(base64url: string) {
  const base64 = (base64url + "=".repeat((4 - (base64url.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
}

// Pede permissão, cria a inscrição neste celular e guarda no servidor
export async function ligarAvisos(): Promise<boolean> {
  const permissao = await Notification.requestPermission();
  if (permissao !== "granted") {
    await calcular();
    return false;
  }
  const registro = await navigator.serviceWorker.ready;
  const inscricao =
    (await registro.pushManager.getSubscription()) ??
    (await registro.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chaveEmBytes(CHAVE_PUBLICA) }));
  const json = inscricao.toJSON();
  const ok = await salvarInscricao(json.endpoint ?? "", json.keys?.p256dh ?? "", json.keys?.auth ?? "");
  if (!ok) {
    await inscricao.unsubscribe().catch(() => {});
    await calcular();
    return false;
  }
  definir("ligado");
  return true;
}

export async function desligarAvisos() {
  const registro = await navigator.serviceWorker.ready;
  const inscricao = await registro.pushManager.getSubscription();
  if (inscricao) {
    await removerInscricao(inscricao.endpoint);
    await inscricao.unsubscribe().catch(() => {});
  }
  definir("desligado");
}
