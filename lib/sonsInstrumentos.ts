// Som de "show confirmado" / "show pendente" tocado pelo instrumento que a
// pessoa escolheu no Perfil. Tudo sintetizado na hora (nenhum arquivo).
//
// A mesma "receita" vale para todos:
//  - CONFIRMADO: acorde maior subindo que resolve na oitava (sensação de
//    "chegou"), com um grave por baixo e enfeites que variam a cada vez.
//  - SEQUÊNCIA: cada show confirmado seguido sobe um degrau (Dó, Ré, Mi, Fá,
//    Sol); do 3º em diante ganha uma nota a mais.
//  - PENDENTE: só Dó → Sol, sem resolver (o final só vem ao confirmar).
// Bateria, Percussão e DJ seguem a mesma ideia com virada, samba e "drop".

import { bufferDeRuido, envelope, envelopeSustentado, estalo, semitons } from "@/lib/somBase";

type Voz = (c: BaseAudioContext, saida: AudioNode, t: number, freq: number, forca: number, dur: number) => void;
type Acaso = () => number;

const DO3 = 130.81;
const DO4 = 261.63;
const DO5 = 523.25;
const DEGRAUS = [0, 2, 4, 5, 7]; // Dó, Ré, Mi, Fá, Sol

// =====================================================================
// CORDAS DEDILHADAS (Karplus-Strong): violão, guitarra, baixo, cavaco, viola
// Um "puxão" de ruído circula numa linha do tamanho de 1 ciclo da nota e vai
// perdendo brilho, como uma corda real. Cada onda é calculada 1 vez só.
// =====================================================================
const cordasProntas = new Map<string, AudioBuffer>();

function corda(c: BaseAudioContext, freq: number, dur: number, brilho: number, perda: number, posicao: number) {
  const chave = [c.sampleRate, freq.toFixed(2), dur, brilho.toFixed(2), perda, posicao].join("|");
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
  let semente = 12345;
  const ruido = () => {
    semente = (semente * 1103515245 + 12345) & 0x7fffffff;
    return semente / 0x3fffffff - 1;
  };
  const puxao = new Float32Array(periodo);
  let anterior = 0;
  for (let k = 0; k < periodo; k++) {
    anterior += brilho * (ruido() - anterior);
    puxao[k] = anterior;
  }
  const media = puxao.reduce((s, v) => s + v, 0) / periodo; // sem "zumbido" grave
  for (let k = 0; k < periodo; k++) puxao[k] -= media;
  const dedo = Math.max(1, Math.round(periodo * posicao)); // onde a corda foi tocada
  const ler = (k: number) => (k >= 0 ? y[k] : 0);

  for (let k = 0; k < n; k++) {
    const entrada = k < periodo ? puxao[k] - (k >= dedo ? puxao[k - dedo] : 0) : 0;
    const a = ler(k - inteiro) * (1 - fracao) + ler(k - inteiro - 1) * fracao;
    const b = ler(k - inteiro - 1) * (1 - fracao) + ler(k - inteiro - 2) * fracao;
    y[k] = entrada + perda * 0.5 * (a + b);
  }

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

function tocarCorda(c: BaseAudioContext, saida: AudioNode, t: number, buffer: AudioBuffer, ganho: number) {
  const fonte = c.createBufferSource();
  fonte.buffer = buffer;
  const g = c.createGain();
  g.gain.value = ganho;
  fonte.connect(g).connect(saida);
  fonte.start(t);
}

const vozViolao: Voz = (c, s, t, f, forca, dur) =>
  tocarCorda(c, s, t, corda(c, f, dur, 0.45 + 0.3 * forca, 0.9965, 0.13), 0.3 * forca);
const vozGuitarra: Voz = (c, s, t, f, forca, dur) =>
  tocarCorda(c, s, t, corda(c, f, dur, 0.95, 0.998, 0.22), 0.3 * forca);
const vozBaixo: Voz = (c, s, t, f, forca, dur) =>
  tocarCorda(c, s, t, corda(c, f, dur, 0.35, 0.998, 0.2), 0.36 * forca);
const vozCavaquinho: Voz = (c, s, t, f, forca, dur) =>
  tocarCorda(c, s, t, corda(c, f, dur, 0.85, 0.992, 0.15), 0.24 * forca);
// Viola caipira: cordas em pares (uma oitava acima + uma "gêmea" levemente
// desafinada) — é o que dá aquele brilho de ponteio
const vozViola: Voz = (c, s, t, f, forca, dur) => {
  tocarCorda(c, s, t, corda(c, f, dur, 0.75, 0.9965, 0.14), 0.22 * forca);
  tocarCorda(c, s, t + 0.006, corda(c, f * 1.0012, dur, 0.75, 0.9965, 0.11), 0.16 * forca);
  tocarCorda(c, s, t + 0.012, corda(c, f * 2.0015, dur * 0.8, 0.8, 0.995, 0.12), 0.12 * forca);
};

// =====================================================================
// TECLAS
// =====================================================================
// Piano: harmônicos que somem em tempos diferentes + batida do martelo
const vozPiano: Voz = (c, s, t, f, forca, dur) => {
  for (let h = 1; h <= 9; h++) {
    const osc = c.createOscillator();
    osc.frequency.value = f * h * Math.sqrt(1 + 0.0004 * h * h); // corda de piano é "esticada"
    const g = envelope(c, t, (0.16 * forca) / h ** 1.15, dur / (1 + 0.45 * (h - 1)), 0.003);
    osc.connect(g).connect(s);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }
  estalo(c, s, t, 2500, 0.7, 0.05 * forca, 0.015, "lowpass");
};

// Teclado: piano elétrico por FM (brilhante no ataque, macio depois)
const vozTeclado: Voz = (c, s, t, f, forca, dur) => {
  const portadora = c.createOscillator();
  portadora.frequency.value = f;
  const modulador = c.createOscillator();
  modulador.frequency.value = f;
  const indice = c.createGain();
  indice.gain.setValueAtTime(f * 1.6, t);
  indice.gain.exponentialRampToValueAtTime(f * 0.25, t + 0.25);
  modulador.connect(indice).connect(portadora.frequency);
  const g = envelope(c, t, 0.3 * forca, dur, 0.003);
  portadora.connect(g).connect(s);
  const ping = c.createOscillator();
  ping.frequency.value = f * 4;
  const gp = envelope(c, t, 0.05 * forca, 0.08, 0.001);
  ping.connect(gp).connect(s);
  for (const o of [portadora, modulador, ping]) {
    o.start(t);
    o.stop(t + dur + 0.05);
  }
};

// Sanfona: duas palhetas levemente desafinadas (o "musette") + fole
const vozSanfona: Voz = (c, s, t, f, forca, dur) => {
  const filtro = c.createBiquadFilter();
  filtro.type = "lowpass";
  filtro.frequency.value = 2600;
  const g = envelopeSustentado(c, t, 0.07 * forca, dur, 0.04, 0.18);
  filtro.connect(g).connect(s);
  for (const [mult, tipo, amp] of [
    [0.996, "sawtooth", 1],
    [1.004, "sawtooth", 1],
    [0.5, "square", 0.35],
  ] as const) {
    const osc = c.createOscillator();
    osc.type = tipo;
    osc.frequency.value = f * mult;
    const ga = c.createGain();
    ga.gain.value = amp;
    osc.connect(ga).connect(filtro);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }
};

// =====================================================================
// SOPROS E ARCO (sustentados, com vibrato)
// =====================================================================
function vibrato(c: BaseAudioContext, alvo: AudioParam, t: number, freq: number, profundidade: number, atraso: number, dur: number) {
  const lfo = c.createOscillator();
  lfo.frequency.value = freq;
  const prof = c.createGain();
  prof.gain.setValueAtTime(0, t);
  prof.gain.linearRampToValueAtTime(0, t + atraso);
  prof.gain.linearRampToValueAtTime(profundidade, t + atraso + 0.15);
  lfo.connect(prof).connect(alvo);
  lfo.start(t);
  lfo.stop(t + dur + 0.05);
}

// Flauta: quase senoidal + sopro
const vozFlauta: Voz = (c, s, t, f, forca, dur) => {
  const g = envelopeSustentado(c, t, 0.17 * forca, dur, 0.06, 0.14);
  g.connect(s);
  for (const [h, amp] of [
    [1, 1],
    [2, 0.16],
    [3, 0.05],
  ] as const) {
    const osc = c.createOscillator();
    osc.frequency.value = f * h;
    vibrato(c, osc.frequency, t, 5, f * h * 0.006, 0.15, dur);
    const ga = c.createGain();
    ga.gain.value = amp;
    osc.connect(ga).connect(g);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }
  estalo(c, s, t, f * 2, 2, 0.05 * forca, 0.12); // o "fff" do sopro
};

// Metais/palheta: dente-de-serra com filtro que "abre" no ataque
type OpcoesSopro = {
  corteMax: number;
  corteFinal: number;
  formante: number;
  deslize: number; // a nota entra em (freq × deslize) e escorrega até a certa
  tempoDeslize?: number;
  vib: number;
  ganho: number;
};
function vozSopro(opcoes: OpcoesSopro): Voz {
  return (c, s, t, f, forca, dur) => {
    const osc = c.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(f * opcoes.deslize, t); // entra um pouquinho abaixo
    osc.frequency.exponentialRampToValueAtTime(f, t + (opcoes.tempoDeslize ?? 0.06));
    vibrato(c, osc.frequency, t, 5.5, f * opcoes.vib, 0.18, dur);
    const filtro = c.createBiquadFilter();
    filtro.type = "lowpass";
    filtro.Q.value = 1.2;
    filtro.frequency.setValueAtTime(500, t);
    filtro.frequency.linearRampToValueAtTime(opcoes.corteMax, t + 0.04);
    filtro.frequency.linearRampToValueAtTime(opcoes.corteFinal, t + 0.2);
    const formante = c.createBiquadFilter();
    formante.type = "peaking";
    formante.frequency.value = opcoes.formante;
    formante.Q.value = 1.4;
    formante.gain.value = 6;
    const g = envelopeSustentado(c, t, opcoes.ganho * forca, dur, 0.025, 0.12);
    osc.connect(filtro).connect(formante).connect(g).connect(s);
    osc.start(t);
    osc.stop(t + dur + 0.05);
    estalo(c, s, t, 1800, 1, 0.025 * forca, 0.04); // ataque de língua/sopro
  };
}
const vozSax = vozSopro({ corteMax: 3200, corteFinal: 2300, formante: 1100, deslize: 0.94, vib: 0.007, ganho: 0.09 });
const vozTrompete = vozSopro({ corteMax: 4200, corteFinal: 2800, formante: 1400, deslize: 0.985, vib: 0.005, ganho: 0.08 });
const OPCOES_TROMBONE: OpcoesSopro = { corteMax: 2200, corteFinal: 1500, formante: 600, deslize: 0.985, vib: 0.004, ganho: 0.1 };
const vozTrombone = vozSopro(OPCOES_TROMBONE);

// Violino: arco (ataque mais lento), brilho de caixa e vibrato
const vozViolino: Voz = (c, s, t, f, forca, dur) => {
  const osc = c.createOscillator();
  osc.type = "sawtooth";
  osc.frequency.value = f;
  vibrato(c, osc.frequency, t, 6, f * 0.007, 0.12, dur);
  const caixa = c.createBiquadFilter();
  caixa.type = "peaking";
  caixa.frequency.value = 2800;
  caixa.Q.value = 1;
  caixa.gain.value = 5;
  const corte = c.createBiquadFilter();
  corte.type = "lowpass";
  corte.frequency.value = 5000;
  const g = envelopeSustentado(c, t, 0.07 * forca, dur, 0.07, 0.16);
  osc.connect(caixa).connect(corte).connect(g).connect(s);
  osc.start(t);
  osc.stop(t + dur + 0.05);
  estalo(c, s, t, 5000, 0.8, 0.012 * forca, 0.1, "highpass"); // atrito do arco
};

// =====================================================================
// VOZ (formantes: o filtro da boca que faz o "aaa" ou o "uuu")
// =====================================================================
const VOGAIS = {
  a: [
    [800, 1],
    [1150, 0.5],
    [2900, 0.22],
  ],
  u: [
    [325, 1],
    [700, 0.35],
    [2530, 0.12],
  ],
} as const;

function vozCantada(vogal: keyof typeof VOGAIS, ganho: number): Voz {
  return (c, s, t, f, forca, dur) => {
    const fonte = c.createOscillator(); // as cordas vocais
    fonte.type = "sawtooth";
    fonte.frequency.value = f;
    vibrato(c, fonte.frequency, t, 5.5, f * 0.009, 0.2, dur);
    const g = envelopeSustentado(c, t, ganho * forca, dur, 0.06, 0.18);
    g.connect(s);
    for (const [freq, amp] of VOGAIS[vogal]) {
      const filtro = c.createBiquadFilter();
      filtro.type = "bandpass";
      filtro.frequency.value = freq;
      filtro.Q.value = freq / 90; // banda de ~90 Hz, como na voz
      const ga = c.createGain();
      ga.gain.value = amp;
      fonte.connect(filtro).connect(ga).connect(g);
    }
    fonte.start(t);
    fonte.stop(t + dur + 0.05);
  };
}
const vozCantor = vozCantada("a", 0.5);
const vozCoro1 = vozCantada("u", 0.55);
// Backing vocal: cada nota cantada por duas vozes levemente diferentes
const vozCoro: Voz = (c, s, t, f, forca, dur) => {
  vozCoro1(c, s, t, f * 0.997, forca * 0.8, dur);
  vozCoro1(c, s, t + 0.015, f * 1.003, forca * 0.8, dur);
};

// =====================================================================
// CADEIAS DE EFEITO (a "caixa" ou o "amplificador" de cada instrumento)
// =====================================================================
type Cadeia = (c: BaseAudioContext, destino: AudioNode) => AudioNode;

function filtros(c: BaseAudioContext, destino: AudioNode, lista: [BiquadFilterType, number, number, number][]) {
  let entrada: AudioNode = destino;
  for (const [tipo, freq, q, ganho] of [...lista].reverse()) {
    const f = c.createBiquadFilter();
    f.type = tipo;
    f.frequency.value = freq;
    f.Q.value = q;
    f.gain.value = ganho;
    f.connect(entrada);
    entrada = f;
  }
  return entrada;
}

const madeira: Cadeia = (c, d) =>
  filtros(c, d, [
    ["highpass", 75, 0.7, 0],
    ["peaking", 110, 1.2, 5],
    ["peaking", 230, 1.4, 3],
    ["lowpass", 5500, 0.7, 0],
  ]);
const amplificador: Cadeia = (c, d) => {
  // Saturação leve (válvula) + caixa de som de guitarra
  const saturacao = c.createWaveShaper();
  const curva = new Float32Array(1024);
  for (let i = 0; i < 1024; i++) {
    const x = (i / 1023) * 2 - 1;
    curva[i] = Math.tanh(2.2 * x) / Math.tanh(2.2);
  }
  saturacao.curve = curva;
  const caixa = filtros(c, d, [
    ["highpass", 90, 0.7, 0],
    ["peaking", 1600, 1, 4],
    ["lowpass", 4200, 0.8, 0],
  ]);
  saturacao.connect(caixa);
  const entrada = c.createGain();
  entrada.gain.value = 1.6;
  entrada.connect(saturacao);
  return entrada;
};
const graveLimpo: Cadeia = (c, d) =>
  filtros(c, d, [
    ["highpass", 35, 0.7, 0],
    ["peaking", 80, 1, 3],
    ["lowpass", 2200, 0.7, 0],
  ]);
const brilhante: Cadeia = (c, d) =>
  filtros(c, d, [
    ["highpass", 180, 0.7, 0],
    ["peaking", 2500, 1, 3],
  ]);
const semGraveDeFM: Cadeia = (c, d) => filtros(c, d, [["highpass", 180, 0.7, 0]]);
const direto: Cadeia = (_c, d) => d;

// =====================================================================
// ENFEITES do final (variam a cada vez)
// =====================================================================
type Enfeite = "harmonico" | "brilho" | "nenhum";

function enfeitar(c: BaseAudioContext, s: AudioNode, t: number, raiz: number, degrau: number, tipo: Enfeite, acaso: Acaso) {
  if (tipo === "nenhum") return;
  const acorde = [0, 7, 12, 16, 19];
  const qtd = 2 + Math.min(degrau, 3);
  for (let i = 0; i < qtd; i++) {
    const n = acorde[Math.floor(acaso() * acorde.length)];
    const quando = t + 0.08 + acaso() * 0.4;
    const forca = 0.6 + acaso() * 0.4;
    const f = semitons(raiz * 4, n);
    const osc = c.createOscillator();
    osc.frequency.value = f;
    // harmônico de corda: puro e longo; brilho: tipo glockenspiel, curtinho
    const g = envelope(c, quando, (tipo === "harmonico" ? 0.06 : 0.045) * forca, tipo === "harmonico" ? 0.5 : 0.22, 0.003);
    osc.connect(g).connect(s);
    osc.start(quando);
    osc.stop(quando + 0.6);
  }
}

// =====================================================================
// RECEITA dos instrumentos com notas
// =====================================================================
type Receita = {
  voz: Voz;
  base: number; // nota de Dó do instrumento (degrau 0)
  passo: number; // tempo entre as notas do arpejo (s)
  durNota: number;
  durFinal: number;
  grave?: { voz: Voz; oitavas: number }; // nota grave junto com a 1ª
  cadeia: Cadeia;
  enfeite: Enfeite;
  ganho: number;
  rasqueado?: boolean; // cavaquinho: acorde "batido" em vez de dedilhado
  deslizeFinal?: boolean; // trombone: a última nota chega deslizando a vara
};

const RECEITAS: Record<string, Receita> = {
  Violão: { voz: vozViolao, base: DO4, passo: 0.07, durNota: 1.3, durFinal: 1.6, grave: { voz: vozViolao, oitavas: 1 }, cadeia: madeira, enfeite: "harmonico", ganho: 0.77 },
  Guitarra: { voz: vozGuitarra, base: DO4, passo: 0.06, durNota: 1.3, durFinal: 1.8, grave: { voz: vozGuitarra, oitavas: 1 }, cadeia: amplificador, enfeite: "harmonico", ganho: 0.22 },
  Baixo: { voz: vozBaixo, base: DO3, passo: 0.09, durNota: 1.2, durFinal: 1.6, grave: { voz: vozBaixo, oitavas: 1 }, cadeia: graveLimpo, enfeite: "harmonico", ganho: 0.56 },
  Cavaquinho: { voz: vozCavaquinho, base: DO5, passo: 0.02, durNota: 0.9, durFinal: 1.1, cadeia: brilhante, enfeite: "harmonico", ganho: 1.24, rasqueado: true },
  "Viola caipira": { voz: vozViola, base: DO4, passo: 0.08, durNota: 1.3, durFinal: 1.6, grave: { voz: vozViolao, oitavas: 1 }, cadeia: madeira, enfeite: "harmonico", ganho: 0.85 },
  Piano: { voz: vozPiano, base: DO4, passo: 0.07, durNota: 1.2, durFinal: 1.6, grave: { voz: vozPiano, oitavas: 1 }, cadeia: direto, enfeite: "brilho", ganho: 0.47 },
  Teclado: { voz: vozTeclado, base: DO5, passo: 0.075, durNota: 0.9, durFinal: 1.2, grave: { voz: vozTeclado, oitavas: 2 }, cadeia: semGraveDeFM, enfeite: "brilho", ganho: 0.4 },
  Sanfona: { voz: vozSanfona, base: DO4, passo: 0.09, durNota: 0.75, durFinal: 0.8, grave: { voz: vozSanfona, oitavas: 1 }, cadeia: direto, enfeite: "nenhum", ganho: 0.55 },
  Flauta: { voz: vozFlauta, base: DO5, passo: 0.11, durNota: 0.22, durFinal: 0.75, cadeia: direto, enfeite: "brilho", ganho: 0.41 },
  Saxofone: { voz: vozSax, base: DO4, passo: 0.11, durNota: 0.2, durFinal: 0.75, cadeia: direto, enfeite: "nenhum", ganho: 0.83 },
  Trompete: { voz: vozTrompete, base: DO4, passo: 0.1, durNota: 0.16, durFinal: 0.75, cadeia: direto, enfeite: "nenhum", ganho: 1.0 },
  Trombone: { voz: vozTrombone, base: DO3, passo: 0.12, durNota: 0.2, durFinal: 0.8, cadeia: direto, enfeite: "nenhum", ganho: 0.77, deslizeFinal: true },
  Violino: { voz: vozViolino, base: DO5, passo: 0.12, durNota: 0.22, durFinal: 0.85, cadeia: direto, enfeite: "harmonico", ganho: 1.08 },
  Voz: { voz: vozCantor, base: DO4, passo: 0.13, durNota: 0.24, durFinal: 0.85, cadeia: direto, enfeite: "nenhum", ganho: 1.44 },
  "Backing vocal": { voz: vozCoro, base: DO4, passo: 0.12, durNota: 0.95, durFinal: 0.95, cadeia: direto, enfeite: "brilho", ganho: 0.2 },
};

function tocarReceita(c: BaseAudioContext, destino: AudioNode, t: number, r: Receita, degrau: number, acaso: Acaso, pendente: boolean) {
  const saida = c.createGain();
  saida.gain.value = r.ganho;
  saida.connect(destino);
  const entrada = r.cadeia(c, saida);
  const raiz = semitons(r.base, pendente ? 0 : DEGRAUS[Math.min(degrau, DEGRAUS.length - 1)]);
  const humano = () => (acaso() - 0.5) * 0.016; // ±8 ms, como alguém tocando

  if (pendente) {
    // Dó → Sol, sem resolver
    r.voz(c, entrada, t, raiz, 0.7, r.durNota + 0.3);
    r.voz(c, entrada, t + Math.max(r.passo, 0.11) + 0.01, semitons(raiz, 7), 0.65, r.durFinal);
    return;
  }

  if (r.grave) r.grave.voz(c, entrada, t, raiz / 2 ** r.grave.oitavas, 0.8, r.durFinal);
  const notas = degrau >= 2 ? [0, 4, 7, 12, 16] : [0, 4, 7, 12];

  if (r.rasqueado) {
    // Cavaco: batida pra baixo, pra cima e o acorde final (samba)
    const batidas = [0, 0.16, 0.32];
    batidas.forEach((quando, b) => {
      const ordem = b === 1 ? [...notas].reverse() : notas;
      ordem.forEach((n, i) => r.voz(c, entrada, t + quando + i * r.passo + humano(), semitons(raiz, n), b === 2 ? 1 : 0.6, b === 2 ? r.durFinal : 0.25));
    });
    enfeitar(c, saida, t + 0.32, raiz, degrau, r.enfeite, acaso);
    return;
  }

  notas.forEach((n, i) => {
    const ultima = i === notas.length - 1;
    const quando = t + i * r.passo + humano();
    const f = semitons(raiz, n);
    if (ultima && r.deslizeFinal) {
      // Trombone: chega na nota final deslizando a vara a partir da anterior
      const anterior = semitons(raiz, notas[i - 1]);
      vozSopro({ ...OPCOES_TROMBONE, deslize: anterior / f, tempoDeslize: 0.14 })(c, entrada, quando, f, 1, r.durFinal);
      return;
    }
    r.voz(c, entrada, quando, f, ultima ? 1 : 0.75, ultima ? r.durFinal : r.durNota);
  });
  enfeitar(c, saida, t + (notas.length - 1) * r.passo, raiz, degrau, r.enfeite, acaso);
}

// =====================================================================
// BATERIA: virada que cresce e resolve no prato
// =====================================================================
function bumbo(c: BaseAudioContext, s: AudioNode, t: number, v: number) {
  const osc = c.createOscillator();
  osc.frequency.setValueAtTime(150, t);
  osc.frequency.exponentialRampToValueAtTime(48, t + 0.12);
  const g = envelope(c, t, 0.5 * v, 0.32, 0.002);
  osc.connect(g).connect(s);
  osc.start(t);
  osc.stop(t + 0.4);
  estalo(c, s, t, 3000, 1, 0.08 * v, 0.006);
}
function caixa(c: BaseAudioContext, s: AudioNode, t: number, v: number) {
  estalo(c, s, t, 1900, 0.8, 0.45 * v, 0.14);
  const osc = c.createOscillator();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(200, t);
  osc.frequency.exponentialRampToValueAtTime(170, t + 0.05);
  const g = envelope(c, t, 0.22 * v, 0.07, 0.001);
  osc.connect(g).connect(s);
  osc.start(t);
  osc.stop(t + 0.12);
}
function tom(c: BaseAudioContext, s: AudioNode, t: number, f: number, v: number) {
  const osc = c.createOscillator();
  osc.frequency.setValueAtTime(f * 1.5, t);
  osc.frequency.exponentialRampToValueAtTime(f, t + 0.05);
  const g = envelope(c, t, 0.38 * v, 0.3, 0.002);
  osc.connect(g).connect(s);
  osc.start(t);
  osc.stop(t + 0.35);
  estalo(c, s, t, f * 4, 1, 0.08 * v, 0.03);
}
// Prato: osciladores "metálicos" (frequências tortas) + chiado agudo
function prato(c: BaseAudioContext, s: AudioNode, t: number, v: number, dur: number, aberto = true) {
  const passaAlta = c.createBiquadFilter();
  passaAlta.type = "highpass";
  passaAlta.frequency.value = aberto ? 5000 : 7500;
  const g = envelope(c, t, 0.16 * v, dur, 0.001);
  passaAlta.connect(g).connect(s);
  for (const f of [263, 400, 527, 588, 845, 1220]) {
    const osc = c.createOscillator();
    osc.type = "square";
    osc.frequency.value = f * 2.3;
    osc.connect(passaAlta);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }
  estalo(c, s, t, 8000, 0.5, 0.12 * v, dur * 0.8, "highpass");
}

function tocarBateria(c: BaseAudioContext, destino: AudioNode, t: number, degrau: number, pendente: boolean) {
  const s = c.createGain();
  s.gain.value = 0.45;
  s.connect(destino);
  if (pendente) {
    // Chimbal fechando, caixa... e o chimbal aberto fica "no ar"
    prato(c, s, t, 0.6, 0.05, false);
    prato(c, s, t + 0.12, 0.6, 0.05, false);
    caixa(c, s, t + 0.24, 0.7);
    prato(c, s, t + 0.36, 0.7, 0.45, false);
    return;
  }
  // Virada: caixa crescendo (mais notas a cada show seguido) e tons descendo
  const golpes = 3 + Math.min(degrau, 4);
  let quando = t;
  for (let i = 0; i < golpes; i++) {
    caixa(c, s, quando, 0.45 + (0.4 * i) / golpes);
    quando += 0.065;
  }
  const afinacao = 2 ** (DEGRAUS[Math.min(degrau, 4)] / 12); // tons sobem com a sequência
  tom(c, s, quando, 220 * afinacao, 0.85);
  tom(c, s, quando + 0.08, 150 * afinacao, 0.9);
  // Resolução: bumbo + prato de ataque + caixa
  const fim = quando + 0.18;
  bumbo(c, s, fim, 1);
  caixa(c, s, fim, 0.8);
  prato(c, s, fim, 1, 1.4);
}

// =====================================================================
// PERCUSSÃO: pandeiro + agogô (o agogô faz as notas)
// =====================================================================
function platinelas(c: BaseAudioContext, s: AudioNode, t: number, v: number) {
  for (let i = 0; i < 4; i++) estalo(c, s, t + i * 0.007, 7000 + i * 600, 1.2, 0.13 * v * (1 - i * 0.2), 0.03, "bandpass");
}
function tum(c: BaseAudioContext, s: AudioNode, t: number, v: number) {
  const osc = c.createOscillator();
  osc.frequency.setValueAtTime(110, t);
  osc.frequency.exponentialRampToValueAtTime(75, t + 0.1);
  const g = envelope(c, t, 0.45 * v, 0.22, 0.002);
  osc.connect(g).connect(s);
  osc.start(t);
  osc.stop(t + 0.3);
  platinelas(c, s, t, v * 0.7);
}
function tapa(c: BaseAudioContext, s: AudioNode, t: number, v: number) {
  estalo(c, s, t, 1100, 1, 0.3 * v, 0.05);
  platinelas(c, s, t, v);
}
function agogo(c: BaseAudioContext, s: AudioNode, t: number, f: number, v: number) {
  for (const [mult, amp, dur] of [
    [1, 1, 0.35],
    [2.76, 0.35, 0.15],
    [5.4, 0.12, 0.08],
  ] as const) {
    const osc = c.createOscillator();
    osc.frequency.value = f * mult;
    const g = envelope(c, t, 0.12 * v * amp, dur, 0.001);
    osc.connect(g).connect(s);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }
}

function tocarPercussao(c: BaseAudioContext, destino: AudioNode, t: number, degrau: number, acaso: Acaso, pendente: boolean) {
  const s = c.createGain();
  s.gain.value = 0.64;
  s.connect(destino);
  const raiz = semitons(DO5, pendente ? 0 : DEGRAUS[Math.min(degrau, 4)]);
  if (pendente) {
    tum(c, s, t, 0.8);
    agogo(c, s, t, raiz, 0.8);
    tapa(c, s, t + 0.15, 0.6);
    agogo(c, s, t + 0.15, semitons(raiz, 7), 0.8);
    return;
  }
  // Frase de samba: tum-ki-ta-ki... com o agogô subindo o acorde
  const notas = degrau >= 2 ? [0, 4, 7, 12, 16] : [0, 4, 7, 12];
  const passo = 0.085;
  notas.forEach((n, i) => {
    const quando = t + i * passo + (acaso() - 0.5) * 0.01;
    if (i === 0) tum(c, s, quando, 0.9);
    else if (i % 2) platinelas(c, s, quando, 0.7);
    else tapa(c, s, quando, 0.7);
    agogo(c, s, quando, semitons(raiz, n), i === notas.length - 1 ? 1 : 0.75);
  });
  // Resolve num "TUM" forte com rufar das platinelas
  const fim = t + notas.length * passo;
  tum(c, s, fim, 1);
  for (let i = 0; i < 6; i++) platinelas(c, s, fim + 0.03 + i * 0.035, 0.6 * (1 - i / 7));
}

// =====================================================================
// DJ: "riser" que sobe e o "drop" (acorde de sintetizador + bumbo)
// =====================================================================
function riser(c: BaseAudioContext, s: AudioNode, t: number, dur: number, raiz: number) {
  const fonte = c.createBufferSource();
  fonte.buffer = bufferDeRuido(c);
  const filtro = c.createBiquadFilter();
  filtro.type = "bandpass";
  filtro.Q.value = 3;
  filtro.frequency.setValueAtTime(400, t);
  filtro.frequency.exponentialRampToValueAtTime(7000, t + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.25, t + dur);
  g.gain.setValueAtTime(0.0001, t + dur + 0.005); // corta seco
  fonte.connect(filtro).connect(g).connect(s);
  fonte.start(t);
  fonte.stop(t + dur + 0.02);
  const osc = c.createOscillator();
  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(raiz / 2, t);
  osc.frequency.exponentialRampToValueAtTime(raiz * 2, t + dur);
  const go = c.createGain();
  go.gain.setValueAtTime(0.0001, t);
  go.gain.exponentialRampToValueAtTime(0.03, t + dur);
  go.gain.setValueAtTime(0.0001, t + dur + 0.005);
  const lp = c.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 3000;
  osc.connect(lp).connect(go).connect(s);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function tocarDJ(c: BaseAudioContext, destino: AudioNode, t: number, degrau: number, pendente: boolean) {
  const s = c.createGain();
  s.gain.value = 0.52;
  s.connect(destino);
  const raiz = semitons(DO4, pendente ? 0 : DEGRAUS[Math.min(degrau, 4)]);
  const subida = pendente ? 0.55 : Math.max(0.22, 0.38 - degrau * 0.04);
  riser(c, s, t, subida, raiz);
  if (pendente) return; // sobe... e não cai (o "drop" vem ao confirmar)

  const drop = t + subida;
  bumbo(c, s, drop, 1);
  // Acorde "supersaw": cada nota com 3 serras desafinadas, filtro abrindo
  const filtro = c.createBiquadFilter();
  filtro.type = "lowpass";
  filtro.Q.value = 2;
  filtro.frequency.setValueAtTime(300, drop);
  filtro.frequency.exponentialRampToValueAtTime(5000, drop + 0.08);
  filtro.frequency.exponentialRampToValueAtTime(1200, drop + 0.6);
  const g = envelope(c, drop, 0.05, 0.7, 0.005);
  filtro.connect(g).connect(s);
  const notas = degrau >= 2 ? [0, 4, 7, 12, 16] : [0, 4, 7, 12];
  for (const n of notas) {
    for (const desafina of [0.993, 1, 1.007]) {
      const osc = c.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.value = semitons(raiz, n) * desafina;
      osc.connect(filtro);
      osc.start(drop);
      osc.stop(drop + 0.8);
    }
  }
  // Sub grave
  const sub = c.createOscillator();
  sub.frequency.value = raiz / 4;
  const gs = envelope(c, drop, 0.3, 0.5, 0.005);
  sub.connect(gs).connect(s);
  sub.start(drop);
  sub.stop(drop + 0.6);
  // Segundo bumbo a partir do 2º show seguido (mais "festa")
  if (degrau >= 1) bumbo(c, s, drop + 0.25, 0.8);
}

// =====================================================================
// PONTOS DE ENTRADA
// =====================================================================
export const INSTRUMENTOS_COM_SOM = [...Object.keys(RECEITAS), "Bateria", "Percussão", "DJ"];

function tocar(c: BaseAudioContext, destino: AudioNode, t: number, instrumento: string, degrau: number, acaso: Acaso, pendente: boolean) {
  if (instrumento === "Bateria") return tocarBateria(c, destino, t, degrau, pendente);
  if (instrumento === "Percussão") return tocarPercussao(c, destino, t, degrau, acaso, pendente);
  if (instrumento === "DJ") return tocarDJ(c, destino, t, degrau, pendente);
  tocarReceita(c, destino, t, RECEITAS[instrumento] ?? RECEITAS["Violão"], degrau, acaso, pendente);
}

// `degrau`: 0 = 1º show confirmado da sequência, 1 = 2º, ...
// `acaso`: pequenas variações a cada vez (nunca soa 100% igual)
export function somConquista(
  c: BaseAudioContext,
  destino: AudioNode,
  t: number,
  instrumento = "Violão",
  degrau = 0,
  acaso: Acaso = Math.random,
) {
  tocar(c, destino, t, instrumento, degrau, acaso, false);
}

export function somPendente(c: BaseAudioContext, destino: AudioNode, t: number, instrumento = "Violão") {
  tocar(c, destino, t, instrumento, 0, Math.random, true);
}
