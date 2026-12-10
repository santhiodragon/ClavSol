// Efeitos sonoros do app, todos sintetizados na hora (nenhum arquivo de áudio).
//
// - tique():   "roleta" ao rolar a roda de horário (um tique por número)
// - toque():   toque suave em botões, links e no calendário
// - sucesso(): show salvo: o "ka-CHING" de caixa registradora tocado por
//              instrumentos (aro de caixa + sino/vibrafone + baixo suave)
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

// Sino do "CHING", medido do som de referência (caixa registradora):
// nota principal ~1380 Hz e parciais em 2,61x, 4,6x, 5,2x e 6,9x. Aqui fica
// mais "instrumento" (a nota principal manda, os metais ficam por baixo) e
// afinado em Fá (1396,9 Hz). Cada parcial: [multiplicador, volume, duração s]
const SINO_CAIXA: [number, number, number][] = [
  [1, 1, 1.3],
  [2.607, 0.55, 0.8],
  [4.596, 0.25, 0.35],
  [5.21, 0.1, 0.25],
  [6.87, 0.06, 0.15],
];
const NOTA_SINO = 1396.9; // Fá agudo (F6)
const NOTA_BAIXO = 87.31; // Fá grave (F2), 4 oitavas abaixo do sino
const TREMOLO_HZ = 11.4; // o "vibrato" do sino original (igual ao motor do vibrafone)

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
  // 1) "KA": aro de caixa (cross-stick) no lugar da alavanca da caixa
  const corpo = c.createOscillator();
  corpo.frequency.setValueAtTime(240, t);
  corpo.frequency.exponentialRampToValueAtTime(190, t + 0.04);
  const gCorpo = envelope(c, t, 0.08, 0.05, 0.001);
  corpo.connect(gCorpo).connect(saida);
  corpo.start(t);
  corpo.stop(t + 0.08);
  estalo(c, saida, t, 620, 2.5, 0.22, 0.07); // a madeira do aro
  estalo(c, saida, t + 0.035, 820, 2, 0.1, 0.045); // o "repique" (no original são 2 estalos)
  estalo(c, saida, t, 10000, 1.5, 0.035, 0.03); // chiadinho agudo (como no original)

  // 2) "CHING" 0,18 s depois: sino com tremolo, como um vibrafone
  const tg = t + 0.18;
  const bus = c.createGain();
  bus.gain.value = 0.78;
  const lfo = c.createOscillator();
  lfo.frequency.value = TREMOLO_HZ;
  const prof = c.createGain();
  prof.gain.value = 0.22; // tremolo leve
  lfo.connect(prof).connect(bus.gain);
  bus.connect(saida);
  lfo.start(tg);
  lfo.stop(tg + 1.5);
  estalo(c, saida, tg, 9500, 2, 0.05, 0.02); // baqueta batendo no metal
  metal(c, bus, tg, NOTA_SINO, 0.09, SINO_CAIXA);

  // 3) Um baixo suave na mesma nota, por baixo (dá "corpo" e cara de música)
  const harmonicos: [number, number][] = [
    [1, 1],
    [2, 0.5],
    [3, 0.22],
  ];
  for (const [h, amp] of harmonicos) {
    const osc = c.createOscillator();
    osc.frequency.value = NOTA_BAIXO * h;
    const g = envelope(c, tg, 0.07 * amp, 0.7 / h, 0.006);
    osc.connect(g).connect(saida);
    osc.start(tg);
    osc.stop(tg + 0.8);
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
