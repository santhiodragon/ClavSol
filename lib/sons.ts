// Efeitos sonoros do app, todos sintetizados na hora (nenhum arquivo de áudio).
//
// - tique():   "roleta" ao rolar a roda de horário (um tique por número)
// - toque():   toque suave em botões, links e no calendário
// - showConfirmado(): "conquista" musical ao salvar show CONFIRMADO. Violão
//              dedilhando um acorde maior que resolve na oitava, com
//              harmônicos no final. Sequência:
//              cada show confirmado seguido sobe um degrau (Dó, Ré, Mi, Fá, Sol)
//              e, a partir do 3º, ganha uma nota a mais: dá vontade de "subir".
// - showPendente(): só duas notas de violão (Dó→Sol), sem resolver. Fica "no ar" de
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

// ---------- "conquista": violão (corda dedilhada) + harmônicos ----------
// Corda de violão pelo método Karplus-Strong: um "puxão" de ruído circula
// numa linha do tamanho de 1 ciclo da nota e vai perdendo brilho, igual a
// uma corda real. As ondas são calculadas uma vez e guardadas.
const cordasProntas = new Map<string, AudioBuffer>();

function cordaDeViolao(c: BaseAudioContext, freq: number, dur: number, brilho: number) {
  const chave = `${c.sampleRate}-${freq.toFixed(2)}-${dur}-${brilho}`;
  const pronta = cordasProntas.get(chave);
  if (pronta) return pronta;

  const taxa = c.sampleRate;
  const n = Math.floor(taxa * dur);
  const y = new Float32Array(n);
  const atraso = taxa / freq - 0.5; // o filtro de média soma meio "passo"
  const inteiro = Math.floor(atraso);
  const fracao = atraso - inteiro;
  const periodo = Math.ceil(taxa / freq);

  // Puxão: ruído suavizado (menos brilho = dedo; mais = palheta)
  // e "posição do dedo" na corda (tira alguns harmônicos, dá o timbre)
  let semente = 12345;
  const ruido = () => {
    semente = (semente * 1103515245 + 12345) & 0x7fffffff;
    return semente / 0x3fffffff - 1;
  };
  const puxao = new Float32Array(periodo);
  let anterior = 0;
  for (let k = 0; k < periodo; k++) {
    anterior = anterior + brilho * (ruido() - anterior);
    puxao[k] = anterior;
  }
  // Tira a "média" do puxão: senão sobra um deslocamento parado (zumbido grave)
  const media = puxao.reduce((soma, v) => soma + v, 0) / periodo;
  for (let k = 0; k < periodo; k++) puxao[k] -= media;
  const posicao = Math.max(1, Math.round(periodo * 0.13));
  const ler = (k: number) => (k >= 0 ? y[k] : 0);
  const perda = 0.9965; // quanto a corda perde a cada volta (sustentação)

  for (let k = 0; k < n; k++) {
    const entrada = k < periodo ? puxao[k] - (k >= posicao ? puxao[k - posicao] : 0) : 0;
    // valor de "1 ciclo atrás" com atraso fracionário (afinação exata)
    const a = ler(k - inteiro) * (1 - fracao) + ler(k - inteiro - 1) * fracao;
    const b = ler(k - inteiro - 1) * (1 - fracao) + ler(k - inteiro - 2) * fracao;
    y[k] = entrada + perda * 0.5 * (a + b);
  }

  // Normaliza e some no final sem estalo
  let pico = 0;
  for (let k = 0; k < n; k++) pico = Math.max(pico, Math.abs(y[k]));
  const fim = Math.floor(taxa * 0.08);
  for (let k = 0; k < n; k++) {
    y[k] /= pico || 1;
    if (k > n - fim) y[k] *= (n - k) / fim;
  }
  const buffer = c.createBuffer(1, n, taxa);
  buffer.copyToChannel(y, 0);
  cordasProntas.set(chave, buffer);
  return buffer;
}

function notaViolao(c: BaseAudioContext, saida: AudioNode, t: number, freq: number, forca: number, dur: number) {
  const fonte = c.createBufferSource();
  fonte.buffer = cordaDeViolao(c, freq, dur, 0.45 + 0.3 * forca);
  const g = c.createGain();
  g.gain.value = 0.3 * forca;
  fonte.connect(g).connect(saida);
  fonte.start(t);
}

// Caixa do violão: realça os graves "de madeira" e corta o chiado
function corpoDoViolao(c: BaseAudioContext, destino: AudioNode) {
  const limpa = c.createBiquadFilter();
  limpa.type = "highpass"; // nada abaixo da corda mais grave
  limpa.frequency.value = 75;
  const madeira1 = c.createBiquadFilter();
  madeira1.type = "peaking";
  madeira1.frequency.value = 110;
  madeira1.Q.value = 1.2;
  madeira1.gain.value = 5;
  const madeira2 = c.createBiquadFilter();
  madeira2.type = "peaking";
  madeira2.frequency.value = 230;
  madeira2.Q.value = 1.4;
  madeira2.gain.value = 3;
  const corte = c.createBiquadFilter();
  corte.type = "lowpass";
  corte.frequency.value = 5500;
  limpa.connect(madeira1).connect(madeira2).connect(corte).connect(destino);
  return limpa;
}

// Harmônico natural (o "plim" de encostar o dedo na casa 12): quase senoidal
function harmonico(c: BaseAudioContext, saida: AudioNode, t: number, freq: number, forca: number) {
  const osc = c.createOscillator();
  osc.frequency.value = freq;
  const g = envelope(c, t, 0.06 * forca, 0.5, 0.004);
  osc.connect(g).connect(saida);
  osc.start(t);
  osc.stop(t + 0.6);
}

const DO4 = 261.63;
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
  saida.gain.value = 0.7;
  saida.connect(destino);
  const violao = corpoDoViolao(c, saida);

  const raiz = semitons(DO4, DEGRAUS[Math.min(degrau, DEGRAUS.length - 1)]);
  const humano = () => (acaso() - 0.5) * 0.016; // ±8 ms, como alguém tocando

  // Bordão (corda grave) junto com a 1ª nota
  notaViolao(c, violao, t, raiz / 2, 0.8, 1.6);
  // Dedilhado maior subindo e resolvendo na oitava (+ a 3ª lá em cima do 3º show em diante)
  const notas = degrau >= 2 ? [0, 4, 7, 12, 16] : [0, 4, 7, 12];
  notas.forEach((n, i) => {
    const ultima = i === notas.length - 1;
    notaViolao(c, violao, t + 0.07 * i + humano(), semitons(raiz, n), ultima ? 1 : 0.75, ultima ? 1.6 : 1.3);
  });

  // Harmônicos espalhados depois da resolução (nota e momento mudam a cada vez)
  const fimDedilhado = t + 0.07 * (notas.length - 1);
  const acorde = [0, 7, 12, 16, 19];
  const qtd = 2 + Math.min(degrau, 3);
  for (let i = 0; i < qtd; i++) {
    const n = acorde[Math.floor(acaso() * acorde.length)];
    harmonico(c, saida, fimDedilhado + 0.08 + acaso() * 0.4, semitons(raiz * 4, n), 0.6 + acaso() * 0.4);
  }
}

// Pendente: Dó → Sol no violão, sem resolver (pede a confirmação)
export function somPendente(c: BaseAudioContext, destino: AudioNode, t: number) {
  const saida = c.createGain();
  saida.gain.value = 0.6;
  saida.connect(destino);
  const violao = corpoDoViolao(c, saida);
  notaViolao(c, violao, t, DO4, 0.7, 1.0);
  notaViolao(c, violao, t + 0.12, semitons(DO4, 7), 0.65, 1.1);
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
