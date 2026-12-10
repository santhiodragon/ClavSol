// Efeitos sonoros do app, todos sintetizados na hora (nenhum arquivo de áudio).
//
// - tique():   "roleta" ao rolar a roda de horário (um tique por número)
// - toque():   toque suave em botões, links e no calendário
// - sucesso(): show salvo: caixa registradora clássica (teclas, "CHING!",
//              gaveta abrindo, brilho de "lucro" e gaveta fechando)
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

// Sino da caixa registradora: fundamental forte + parciais metálicas
// (1,003 levemente desafinado = o "brilho" que vibra no sino de verdade)
const SINO_CAIXA: [number, number, number][] = [
  [1, 1, 1.4],
  [1.003, 0.8, 1.4],
  [2, 0.35, 0.9],
  [2.76, 0.3, 0.6],
  [3.99, 0.16, 0.35],
  [5.4, 0.1, 0.22],
];

// Gaveta correndo nos trilhos: ruído grave com "trepidação" das rodinhas
function gaveta(c: BaseAudioContext, saida: AudioNode, t: number, dur: number, pico: number) {
  const fonte = c.createBufferSource();
  fonte.buffer = bufferDeRuido(c);
  fonte.loop = true;
  const filtro = c.createBiquadFilter();
  filtro.type = "lowpass";
  filtro.frequency.value = 1100;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(pico, t + dur * 0.35);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  // Trepidação: o volume "treme" 38 vezes por segundo
  const trem = c.createGain();
  trem.gain.value = 0.6;
  const lfo = c.createOscillator();
  lfo.frequency.value = 38;
  const prof = c.createGain();
  prof.gain.value = 0.4;
  lfo.connect(prof).connect(trem.gain);
  fonte.connect(filtro).connect(g).connect(trem).connect(saida);
  fonte.start(t);
  fonte.stop(t + dur + 0.02);
  lfo.start(t);
  lfo.stop(t + dur + 0.02);
}

// Batida seca (gaveta chegando no fim do trilho)
function batida(c: BaseAudioContext, saida: AudioNode, t: number, pico: number) {
  const osc = c.createOscillator();
  osc.frequency.setValueAtTime(140, t);
  osc.frequency.exponentialRampToValueAtTime(65, t + 0.06);
  const g = envelope(c, t, pico, 0.08, 0.002);
  osc.connect(g).connect(saida);
  osc.start(t);
  osc.stop(t + 0.12);
  estalo(c, saida, t, 900, 1.5, pico * 0.9, 0.035);
}

// "Lucro": brilho de moedas subindo num acorde maior (Dó, Mi, Sol, Dó)
const BRILHO: [number, number][] = [
  [0, 2093],
  [0.055, 2637],
  [0.11, 3136],
  [0.165, 4186],
];
const MOEDA: [number, number, number][] = [
  [1, 1, 0.22],
  [2.76, 0.25, 0.1],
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

export function somSucesso(c: BaseAudioContext, saida: AudioNode, t: number, comBrilho = true) {
  // 1) teclas da caixa: "tec-tec"
  estalo(c, saida, t, 2600, 3, 0.12, 0.018);
  estalo(c, saida, t + 0.05, 3000, 3, 0.1, 0.016);
  // 2) "CHING!": o sino (com o golpe do martelinho)
  estalo(c, saida, t + 0.1, 7000, 0.8, 0.1, 0.02);
  metal(c, saida, t + 0.1, 1760, 0.11, SINO_CAIXA);
  // 3) gaveta abrindo e batendo no fim
  gaveta(c, saida, t + 0.13, 0.32, 0.09);
  batida(c, saida, t + 0.45, 0.13);
  // 4) "lucro": brilho de moedas subindo
  if (comBrilho) {
    for (const [atraso, freq] of BRILHO) metal(c, saida, t + 0.5 + atraso, freq, 0.035, MOEDA);
  }
  // 5) gaveta fechando
  gaveta(c, saida, t + 0.85, 0.16, 0.06);
  batida(c, saida, t + 1.01, 0.1);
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
