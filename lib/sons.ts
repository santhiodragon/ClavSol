// Efeitos sonoros do app, todos sintetizados na hora (nenhum arquivo de áudio).
//
// - tique():   "roleta" ao rolar a roda de horário (um tique por número)
// - toque():   toque suave em botões, links e no calendário
// - showConfirmado(): "conquista" musical ao salvar show CONFIRMADO. Arpejo
//              maior subindo que resolve na oitava, com brilhos. Sequência:
//              cada show confirmado seguido sobe um degrau (Dó, Ré, Mi, Fá, Sol)
//              e, a partir do 3º, ganha uma nota a mais: dá vontade de "subir".
// - showPendente(): só duas notas (Dó→Sol), sem resolver. Fica "no ar" de
//              propósito: o som completo só vem quando o show é confirmado.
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

// ---------- "conquista": piano elétrico (tipo Rhodes) + brilhos ----------
// Piano elétrico por FM: o "ataque" começa brilhante e fica macio (como Rhodes)
function pianoEletrico(c: BaseAudioContext, saida: AudioNode, t: number, freq: number, forca: number, dur: number) {
  const portadora = c.createOscillator();
  portadora.frequency.value = freq;
  const modulador = c.createOscillator();
  modulador.frequency.value = freq;
  const indice = c.createGain();
  indice.gain.setValueAtTime(freq * 1.6, t);
  indice.gain.exponentialRampToValueAtTime(freq * 0.25, t + 0.25);
  modulador.connect(indice).connect(portadora.frequency);
  const g = envelope(c, t, 0.32 * forca, dur, 0.003);
  portadora.connect(g).connect(saida);
  // "Ping" da lâmina metálica no ataque
  const ping = c.createOscillator();
  ping.frequency.value = freq * 4;
  const gp = envelope(c, t, 0.05 * forca, 0.08, 0.001);
  ping.connect(gp).connect(saida);
  for (const o of [portadora, modulador, ping]) {
    o.start(t);
    o.stop(t + dur + 0.05);
  }
}

// Brilhinho agudo (tipo glockenspiel bem baixinho)
function brilho(c: BaseAudioContext, saida: AudioNode, t: number, freq: number, forca: number) {
  const osc = c.createOscillator();
  osc.frequency.value = freq;
  const g = envelope(c, t, 0.05 * forca, 0.22, 0.002);
  osc.connect(g).connect(saida);
  osc.start(t);
  osc.stop(t + 0.3);
}

const DO5 = 523.25;
const semitons = (base: number, n: number) => base * 2 ** (n / 12);
const DEGRAUS = [0, 2, 4, 5, 7]; // Dó, Ré, Mi, Fá, Sol (sobe a cada show seguido)

// `degrau`: 0 = 1º show confirmado da sequência, 1 = 2º, ...
// `acaso`: pequenas variações a cada vez (nunca soa 100% igual)
export function somConquista(
  c: BaseAudioContext,
  destino: AudioNode,
  t: number,
  degrau = 0,
  acaso: () => number = Math.random,
) {
  const saida = c.createGain();
  saida.gain.value = 0.45;
  saida.connect(destino);
  // Filtro que tira o "tum" grave que o FM cria (o grave fica só com o baixo)
  const teclas = c.createBiquadFilter();
  teclas.type = "highpass";
  teclas.frequency.value = 180;
  teclas.connect(saida);

  const raiz = semitons(DO5, DEGRAUS[Math.min(degrau, DEGRAUS.length - 1)]);
  // Arpejo maior subindo e resolvendo na oitava (+ a 3ª lá em cima a partir do 3º)
  const notas = degrau >= 2 ? [0, 4, 7, 12, 16] : [0, 4, 7, 12];
  const humano = () => (acaso() - 0.5) * 0.016; // ±8 ms, como alguém tocando
  notas.forEach((n, i) => {
    const ultima = i === notas.length - 1;
    pianoEletrico(c, teclas, t + i * 0.075 + humano(), semitons(raiz, n), ultima ? 1 : 0.75, ultima ? 1.2 : 0.9);
  });

  // Baixo suave na tônica (corpo)
  const fimArpejo = t + (notas.length - 1) * 0.075;
  for (const [h, amp] of [
    [0.25, 1],
    [0.5, 0.35],
  ] as const) {
    const osc = c.createOscillator();
    osc.frequency.value = raiz * h;
    const g = envelope(c, fimArpejo, 0.12 * amp, 0.8, 0.008);
    osc.connect(g).connect(saida);
    osc.start(fimArpejo);
    osc.stop(fimArpejo + 0.9);
  }

  // Brilhos espalhados depois da resolução (posição e nota mudam a cada vez)
  const acorde = [0, 4, 7, 12, 16, 19, 24];
  const qtd = 4 + Math.min(degrau, 3);
  for (let i = 0; i < qtd; i++) {
    const n = acorde[Math.floor(acaso() * acorde.length)];
    brilho(c, saida, fimArpejo + 0.06 + acaso() * 0.45, semitons(raiz * 4, n), 0.6 + acaso() * 0.4);
  }
}

// Pendente: Dó → Sol, sem resolver (pede a confirmação)
export function somPendente(c: BaseAudioContext, destino: AudioNode, t: number) {
  const saida = c.createGain();
  saida.gain.value = 0.45;
  saida.connect(destino);
  const teclas = c.createBiquadFilter();
  teclas.type = "highpass";
  teclas.frequency.value = 180;
  teclas.connect(saida);
  pianoEletrico(c, teclas, t, DO5, 0.7, 0.6);
  pianoEletrico(c, teclas, t + 0.11, semitons(DO5, 7), 0.6, 0.7);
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

export function showConfirmado() {
  const c = contexto();
  if (c) somConquista(c, c.destination, c.currentTime + 0.02, proximoDegrau());
}

export function showPendente() {
  const c = contexto();
  if (c) somPendente(c, c.destination, c.currentTime + 0.02);
}
