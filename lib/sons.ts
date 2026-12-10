// Efeitos sonoros do app, todos sintetizados na hora (nenhum arquivo de áudio).
//
// - tique():   "roleta" ao rolar a roda de horário (um tique por número)
// - toque():   toque suave em botões, links e no calendário
// - sucesso(): show salvo: o "ka-CHING" de caixa registradora tocado por
//              instrumentos (aro de caixa + sino/vibrafone + chacoalho de
//              platinelas + baixo suave)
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

// Sorteio "fixo" (sempre a mesma sequência): o som sai igual toda vez
function sorteio(semente: number) {
  let a = semente;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let r = Math.imul(a ^ (a >>> 15), 1 | a);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

// Chacoalho: dezenas de "grãozinhos" de ruído bem curtos, como platinelas de
// pandeiro / moedas na gaveta. Começa denso e vai rareando.
function chacoalho(
  c: BaseAudioContext,
  saida: AudioNode,
  t: number,
  dur: number,
  porSegundo: number,
  pico: number,
  [grave, agudo]: [number, number],
  semente: number,
  queda = 3, // quanto mais alto, mais rápido some
) {
  const rnd = sorteio(semente);
  const fonteRuido = bufferDeRuido(c);
  let tg = 0;
  while (tg < dur) {
    const forca = Math.exp((-queda * tg) / dur); // vai sumindo
    const fonte = c.createBufferSource();
    fonte.buffer = fonteRuido;
    const filtro = c.createBiquadFilter();
    filtro.type = "bandpass";
    filtro.frequency.value = grave + (agudo - grave) * rnd();
    filtro.Q.value = 0.6 + rnd() * 0.6; // faixa larga = chiado mais cheio
    const duracao = 0.004 + rnd() * 0.008;
    const g = envelope(c, t + tg, pico * forca * (0.5 + rnd() * 0.5), duracao, 0.0008);
    fonte.connect(filtro).connect(g).connect(saida);
    fonte.start(t + tg, rnd() * 0.1, duracao + 0.01);
    // de vez em quando, uma platinela "tilinta"
    if (rnd() < 0.18) {
      metal(c, saida, t + tg, 5200 + rnd() * 2600, pico * 0.25 * forca, [
        [1, 1, 0.05],
        [1.47, 0.5, 0.035],
      ]);
    }
    // Intervalo até o próximo grão (fica maior conforme o som some)
    tg += ((0.5 + rnd()) / porSegundo) * (1 + (queda * tg) / (1.5 * dur));
  }
}

export function somSucesso(c: BaseAudioContext, destino: AudioNode, t: number) {
  // Volume geral do efeito (deixa tudo mais sutil sem mudar o equilíbrio)
  const saida = c.createGain();
  saida.gain.value = 0.28;
  saida.connect(destino);

  // Medido da referência: som 1 ("KA") e, 0,16 s depois, som 2 ("CHING")
  // seguido do chiado/chacoalho que dura uns 0,4 s.

  // 1) "KA": batida de aro + chacoalho curto e brilhante (~0,1 s)
  estalo(c, saida, t, 650, 2, 1, 0.06); // madeira do aro
  estalo(c, saida, t, 260, 1.5, 0.2, 0.05); // um pouco de corpo
  chacoalho(c, saida, t, 0.09, 180, 3, [2500, 11000], 7, 0.8);

  // 2) "CHING" (0,16 s depois): sino com tremolo de vibrafone
  const tg = t + 0.16;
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
  estalo(c, saida, tg, 9500, 2, 0.12, 0.02); // baqueta batendo no metal
  metal(c, bus, tg, NOTA_SINO, 0.17, SINO_CAIXA);

  // 3) O chiado/chacoalho logo depois do sino (o "lucro" caindo na gaveta)
  chacoalho(c, saida, tg + 0.005, 0.42, 190, 1.8, [4000, 11000], 21);

  // 4) Baixo suave na mesma nota, por baixo (dá corpo e cara de música)
  const harmonicos: [number, number][] = [
    [1, 1],
    [2, 0.5],
    [3, 0.22],
  ];
  for (const [h, amp] of harmonicos) {
    const osc = c.createOscillator();
    osc.frequency.value = NOTA_BAIXO * h;
    const g = envelope(c, tg, 0.11 * amp, 0.7 / h, 0.006);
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
