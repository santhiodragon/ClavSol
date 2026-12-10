// Efeitos sonoros do app, todos sintetizados na hora (nenhum arquivo de áudio).
//
// - tique():   "roleta" ao rolar a roda de horário (um tique por número)
// - toque():   toque suave em botões, links e no calendário
// - sucesso(): show salvo (o "ka-ching" de caixa registradora, discreto e
//              sintetizado aqui: batida da gaveta + sininho + moedas)
//
// Regras:
// - Celular só libera som depois do 1º toque na tela; até lá, fica em silêncio.
// - iPhone com a chave do silencioso ligada não toca (regra do iOS).
// - A pessoa pode desligar tudo no Perfil (guardado neste aparelho).

const CHAVE = "sons"; // localStorage: "desligado" = sem sons

let ctx: AudioContext | null = null;
let ruido: AudioBuffer | null = null;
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

function bufferDeRuido(c: BaseAudioContext) {
  if (ruido && ruido.sampleRate === c.sampleRate) return ruido;
  const b = c.createBuffer(1, Math.floor(c.sampleRate * 0.12), c.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  ruido = b;
  return b;
}

// Envelope: sobe rápido até `pico` e cai até sumir em `queda` segundos
function envelope(c: BaseAudioContext, t: number, pico: number, queda: number, ataque = 0.002) {
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(pico, t + ataque);
  g.gain.exponentialRampToValueAtTime(0.0001, t + ataque + queda);
  return g;
}

// Estalo de ruído filtrado (o "clique" mecânico)
function estalo(c: BaseAudioContext, saida: AudioNode, t: number, freq: number, q: number, pico: number, queda: number) {
  const fonte = c.createBufferSource();
  fonte.buffer = bufferDeRuido(c);
  const filtro = c.createBiquadFilter();
  filtro.type = "bandpass";
  filtro.frequency.value = freq;
  filtro.Q.value = q;
  const g = envelope(c, t, pico, queda, 0.001);
  fonte.connect(filtro).connect(g).connect(saida);
  fonte.start(t);
  fonte.stop(t + queda + 0.02);
}

// Metal batendo: frequências "tortas" (não harmônicas), como sino de verdade.
// Cada parcial: [multiplicador da frequência, volume, duração em s]
function metal(
  c: BaseAudioContext,
  saida: AudioNode,
  t: number,
  freq: number,
  pico: number,
  parciais: [number, number, number][],
) {
  for (const [mult, amp, queda] of parciais) {
    const osc = c.createOscillator();
    osc.type = "sine";
    osc.frequency.value = freq * mult;
    const g = envelope(c, t, pico * amp, queda, 0.002);
    osc.connect(g).connect(saida);
    osc.start(t);
    osc.stop(t + queda + 0.05);
  }
}

// Sininho da caixa registradora (1,004 desafinado de leve = "brilho" que vibra)
const SINO_CAIXA: [number, number, number][] = [
  [1, 1, 1.1],
  [1.004, 0.7, 1.1],
  [2.41, 0.45, 0.55],
  [2.98, 0.3, 0.4],
  [4.07, 0.2, 0.28],
  [5.31, 0.12, 0.18],
];

// Moedas chacoalhando: [atraso, frequência, volume]
const MOEDAS: [number, number, number][] = [
  [0.1, 5300, 0.9],
  [0.14, 6900, 0.6],
  [0.19, 6100, 0.8],
  [0.235, 7700, 0.5],
  [0.29, 5700, 0.6],
  [0.36, 7100, 0.4],
];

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

export function somSucesso(c: BaseAudioContext, saida: AudioNode, t: number) {
  // "KA": alavanca/gaveta da caixa (batida grave + estalos mecânicos)
  const osc = c.createOscillator();
  osc.frequency.setValueAtTime(170, t);
  osc.frequency.exponentialRampToValueAtTime(85, t + 0.05);
  const g = envelope(c, t, 0.16, 0.06, 0.002);
  osc.connect(g).connect(saida);
  osc.start(t);
  osc.stop(t + 0.1);
  estalo(c, saida, t, 1800, 2, 0.16, 0.04);
  estalo(c, saida, t + 0.035, 3400, 3, 0.1, 0.025);

  // "CHING": o sininho clássico
  metal(c, saida, t + 0.07, 2350, 0.075, SINO_CAIXA);

  // Moedas na gaveta, bem baixinho
  for (const [atraso, freq, amp] of MOEDAS) {
    metal(c, saida, t + atraso, freq, 0.02 * amp, [
      [1, 1, 0.09],
      [1.53, 0.5, 0.06],
    ]);
  }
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

export function sucesso() {
  const c = contexto();
  if (c) somSucesso(c, c.destination, c.currentTime + 0.02);
}
