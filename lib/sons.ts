// Efeitos sonoros do app. Quase todos sintetizados na hora; cavaquinho,
// violão e viola caipira usam gravações de verdade (ver amostras.ts).
//
// - tique():   "roleta" ao rolar a roda de horário (um tique por número)
// - toque():   toque suave em botões, links e no calendário
// - showConfirmado(): "conquista" musical ao salvar show CONFIRMADO, tocada
//              pelo instrumento escolhido no Perfil (ver sonsInstrumentos.ts):
//              acorde maior que resolve na oitava. Sequência:
//              cada show confirmado seguido sobe um degrau (Dó, Ré, Mi, Fá, Sol)
//              e, a partir do 3º, ganha uma nota a mais: dá vontade de "subir".
// - avisoChegou() / avisoAberto(): sons dos avisos no celular, tocados pelo
//              instrumento escolhido no Perfil. Chegou = duas notas "no ar"
//              (tensão: dá vontade de abrir); abriu = o acorde resolve
//              (recompensa). Sem instrumento conhecido: o sino (sonsAviso.ts)
// - showPendente(): só duas notas (Dó→Sol) no mesmo instrumento, sem resolver. Fica "no ar" de
//              propósito: o som completo só vem quando o show é confirmado.
//
// Regras:
// - Celular só libera som depois do 1º toque na tela; até lá, fica em silêncio.
// - iPhone com a chave do silencioso ligada não toca (regra do iOS).
// - A pessoa pode desligar tudo no Perfil (guardado neste aparelho).

import { carregarKit, somAmostra, temAmostras } from "@/lib/amostras";
import { envelope, estalo } from "@/lib/somBase";
import { type CategoriaAviso, somAvisoAberto, somAvisoChegou } from "@/lib/sonsAviso";
import { somConquista, somPendente } from "@/lib/sonsInstrumentos";

const CHAVE = "sons"; // localStorage: "desligado" = sem sons

let ctx: AudioContext | null = null;
let ultimoTique = 0;

// ---------- liga/desliga (Perfil) ----------
const ouvintes = new Set<() => void>();

export function sonsLigados() {
  try {
    return localStorage.getItem(CHAVE) !== "desligado";
  } catch {
    return true;
  }
}

export function definirSons(ligado: boolean) {
  try {
    if (ligado) localStorage.removeItem(CHAVE);
    else localStorage.setItem(CHAVE, "desligado");
  } catch {
    // sem localStorage: fica ligado
  }
  ouvintes.forEach((f) => f());
}

export function aoMudarSons(f: () => void) {
  ouvintes.add(f);
  return () => {
    ouvintes.delete(f);
  };
}

// ---------- áudio ----------
function contexto(): AudioContext | null {
  if (typeof window === "undefined" || !sonsLigados()) return null;
  try {
    ctx ??= new AudioContext();
  } catch {
    return null;
  }
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  return ctx.state === "running" ? ctx : null;
}

// Chamado em todo toque na tela: libera o som assim que o celular deixar
export function liberarSom() {
  contexto();
}

// ---------- os 3 sons (versões que recebem o contexto, usadas também para
// gerar a prévia em arquivo) ----------
export function somTique(c: BaseAudioContext, saida: AudioNode, t: number) {
  estalo(c, saida, t, 2600, 4, 0.35, 0.022);
  const osc = c.createOscillator();
  osc.frequency.value = 1400;
  const g = envelope(c, t, 0.08, 0.015, 0.001);
  osc.connect(g).connect(saida);
  osc.start(t);
  osc.stop(t + 0.03);
}

export function somToque(c: BaseAudioContext, saida: AudioNode, t: number) {
  const osc = c.createOscillator();
  osc.type = "sine";
  osc.frequency.setValueAtTime(540, t);
  osc.frequency.exponentialRampToValueAtTime(270, t + 0.05);
  const g = envelope(c, t, 0.1, 0.07, 0.002);
  osc.connect(g).connect(saida);
  osc.start(t);
  osc.stop(t + 0.1);
}

// ---------- uso no app ----------
export function tique() {
  const c = contexto();
  if (!c) return;
  const agora = c.currentTime;
  if (agora - ultimoTique < 0.03) return; // rolagem rápida: no máximo ~33 tiques/s
  ultimoTique = agora;
  somTique(c, c.destination, agora);
}

export function toque() {
  const c = contexto();
  if (c) somToque(c, c.destination, c.currentTime);
}

// Sequência de shows confirmados (vale por 15 min, neste aparelho)
const CHAVE_SEQUENCIA = "sequencia-shows";
const JANELA_SEQUENCIA = 15 * 60 * 1000;

function proximoDegrau() {
  try {
    const salvo = JSON.parse(sessionStorage.getItem(CHAVE_SEQUENCIA) ?? "null") as { n: number; em: number } | null;
    const n = salvo && Date.now() - salvo.em < JANELA_SEQUENCIA ? salvo.n + 1 : 0;
    sessionStorage.setItem(CHAVE_SEQUENCIA, JSON.stringify({ n, em: Date.now() }));
    return n;
  } catch {
    return 0;
  }
}

// Instrumento gravado (cavaco, violão, viola): espera os arquivos até 0,7 s.
// Se ainda não chegaram (internet lenta, 1ª vez), toca o sintetizado e os
// arquivos ficam prontos para a próxima. Nunca tocam os dois juntos.
function tocarInstrumento(instrumento: string, degrau: number, pendente: boolean, espera = 700) {
  const c = contexto();
  if (!c) return;
  const sintetizado = () =>
    pendente
      ? somPendente(c, c.destination, c.currentTime + 0.02, instrumento)
      : somConquista(c, c.destination, c.currentTime + 0.02, instrumento, degrau);
  if (!temAmostras(instrumento)) return sintetizado();

  let decidido = false;
  const reserva = window.setTimeout(() => {
    decidido = true;
    sintetizado();
  }, espera);
  void carregarKit(c, instrumento).then((buffers) => {
    if (decidido) return;
    decidido = true;
    window.clearTimeout(reserva);
    if (buffers) somAmostra(c, c.destination, c.currentTime + 0.02, instrumento, buffers, degrau, pendente);
    else sintetizado();
  });
}

// `instrumento`: o escolhido no Perfil (nome igual ao da lista de instrumentos)
export function showConfirmado(instrumento: string) {
  if (!contexto()) return;
  tocarInstrumento(instrumento, proximoDegrau(), false);
}

export function showPendente(instrumento: string) {
  tocarInstrumento(instrumento, 0, true);
}

// Prévia no Perfil, ao escolher o instrumento (não mexe na sequência)
export function previaInstrumento(instrumento: string) {
  tocarInstrumento(instrumento, 0, false);
}

// ---------- avisos no celular ----------
// Espera o áudio ligar (até ~0,4 s). No app instalado no Android o som sai
// sem precisar tocar na tela; no navegador comum, fica em silêncio.
async function contextoEsperando(): Promise<AudioContext | null> {
  if (typeof window === "undefined" || !sonsLigados()) return null;
  try {
    ctx ??= new AudioContext();
  } catch {
    return null;
  }
  if (ctx.state !== "running") {
    await Promise.race([ctx.resume().catch(() => {}), new Promise((r) => setTimeout(r, 400))]);
  }
  return ctx.state === "running" ? ctx : null;
}

// Instrumento do som (escolhido no Perfil), lembrado neste aparelho para os
// avisos: o app pode abrir direto num aviso, antes de carregar a agenda.
const CHAVE_INSTRUMENTO = "som-instrumento";
export function lembrarInstrumento(nome: string) {
  try {
    localStorage.setItem(CHAVE_INSTRUMENTO, nome);
  } catch {
    // sem localStorage: os avisos usam o sino
  }
}
function instrumentoLembrado(): string | null {
  try {
    return localStorage.getItem(CHAVE_INSTRUMENTO);
  } catch {
    return null;
  }
}

// Aviso chegou com o app aberto: duas notas "no ar" no seu instrumento
// (urgente: chama duas vezes)
export async function avisoChegou(categoria: CategoriaAviso) {
  const c = await contextoEsperando();
  if (!c) return;
  const instrumento = instrumentoLembrado();
  if (!instrumento) return somAvisoChegou(c, c.destination, c.currentTime + 0.02, categoria);
  tocarInstrumento(instrumento, 0, true, 900);
  if (categoria === "urgente") window.setTimeout(() => tocarInstrumento(instrumento, 0, true, 900), 520);
}

// A pessoa tocou no aviso e o app abriu: recompensa
export async function avisoAberto(categoria: CategoriaAviso) {
  const c = await contextoEsperando();
  const instrumento = instrumentoLembrado();
  // No instrumento: o acorde resolve (chamada/urgente = versão "festa")
  if (c && instrumento) {
    const forte = categoria === "chamada" || categoria === "urgente";
    return tocarInstrumento(instrumento, forte ? 2 : 0, false, 1500);
  }
  if (c) somAvisoAberto(c, c.destination, c.currentTime + 0.05, categoria);
}
