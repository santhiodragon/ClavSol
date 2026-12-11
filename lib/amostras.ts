// =====================================================================
// Sons GRAVADOS de verdade: cavaquinho, violão (nylon) e viola caipira,
// tocados pelo Santhiago. Substituem o som sintetizado desses três.
// =====================================================================
// Como funciona:
//  - Cada nota e cada acorde é um arquivo curtinho em /public/sons/v1.
//  - Só baixa os arquivos do instrumento escolhido (e só uma vez).
//  - "Show confirmado": arpejo com as notas gravadas e o acorde no fim.
//    A cada show confirmado em sequência, tudo sobe um pouco de tom
//    (até 5 semitons, para o som continuar natural). No cavaquinho, a
//    partir do 3º seguido, o final vira a batida de samba.
//  - "Pendente": duas notas no ar, sem resolver.
//  - Afinação: cada nota foi medida; o código corrige para o Lá 440.

const PASTA = "/sons/v1/";
const DO3 = 130.81;
const DO4 = 261.63;
const SUBIDA = [0, 2, 4, 5, 5]; // semitons por degrau da sequência (máx. 5)

type Kit = {
  notas: { arquivo: string; f0: number }[]; // f0 = frequência medida na gravação
  acorde: { arquivo: string; correcao: number }; // correcao em cents (afinação medida)
  batida?: { arquivo: string; correcao: number };
  base: number; // nota de referência (Hz) para os semitons abaixo
  arpejo: number[]; // notas do arpejo, em semitons acima da base
  pendente: [number, number];
  passo: number; // segundos entre as notas do arpejo
  ganho: number;
};

const KITS: Record<string, Kit> = {
  Cavaquinho: {
    notas: [
      { arquivo: "cavaquinho-e4", f0: 330.58 },
      { arquivo: "cavaquinho-g4", f0: 390.86 },
      { arquivo: "cavaquinho-c5", f0: 524.76 },
      { arquivo: "cavaquinho-e5", f0: 657.35 },
    ],
    acorde: { arquivo: "cavaquinho-acorde", correcao: -6 },
    batida: { arquivo: "cavaquinho-batida", correcao: -8 },
    base: DO4,
    arpejo: [4, 7, 12, 16], // Mi Sol Dó Mi (o cavaco não tem o Dó grave)
    pendente: [12, 19], // Dó → Sol
    passo: 0.06,
    ganho: 0.9,
  },
  Violão: {
    notas: [
      { arquivo: "violao-c3", f0: 128.94 },
      { arquivo: "violao-e3", f0: 164.34 },
      { arquivo: "violao-g3", f0: 195.43 },
    ],
    acorde: { arquivo: "violao-acorde", correcao: -10 },
    base: DO3,
    arpejo: [0, 4, 7],
    pendente: [0, 7],
    passo: 0.085,
    ganho: 0.95,
  },
  "Viola caipira": {
    notas: [
      { arquivo: "viola-c4", f0: 262.38 },
      { arquivo: "viola-e4", f0: 328.68 },
      { arquivo: "viola-g4", f0: 390.86 },
    ],
    acorde: { arquivo: "viola-acorde", correcao: -9 },
    base: DO4,
    arpejo: [0, 4, 7],
    pendente: [0, 7],
    passo: 0.085,
    ganho: 0.95,
  },
};

export function temAmostras(instrumento: string) {
  return instrumento in KITS;
}

// ---------- carregar (baixa 1x; decodifica 1x por contexto de áudio) ----------
const baixados = new Map<string, Promise<ArrayBuffer>>();
const decodificados = new WeakMap<BaseAudioContext, Map<string, Promise<AudioBuffer>>>();

function arquivosDo(kit: Kit) {
  return [...kit.notas.map((n) => n.arquivo), kit.acorde.arquivo, ...(kit.batida ? [kit.batida.arquivo] : [])];
}

function baixar(arquivo: string) {
  let p = baixados.get(arquivo);
  if (!p) {
    p = fetch(`${PASTA}${arquivo}.mp3`).then((r) => {
      if (!r.ok) throw new Error(`sem o arquivo ${arquivo}`);
      return r.arrayBuffer();
    });
    p.catch(() => baixados.delete(arquivo)); // se falhar, tenta de novo na próxima
    baixados.set(arquivo, p);
  }
  return p;
}

// Deixa os arquivos do instrumento já baixados (chamado ao abrir a agenda/perfil)
export function preCarregarAmostras(instrumento: string) {
  const kit = KITS[instrumento];
  if (!kit || typeof window === "undefined") return;
  for (const a of arquivosDo(kit)) void baixar(a).catch(() => {});
}

function decodificar(c: BaseAudioContext, arquivo: string) {
  let mapa = decodificados.get(c);
  if (!mapa) decodificados.set(c, (mapa = new Map()));
  let p = mapa.get(arquivo);
  if (!p) {
    // decodeAudioData "consome" o buffer: decodifica uma cópia
    p = baixar(arquivo).then((bruto) => c.decodeAudioData(bruto.slice(0)));
    p.catch(() => mapa!.delete(arquivo));
    mapa.set(arquivo, p);
  }
  return p;
}

export type BuffersKit = Record<string, AudioBuffer>;

export async function carregarKit(c: BaseAudioContext, instrumento: string): Promise<BuffersKit | null> {
  const kit = KITS[instrumento];
  if (!kit) return null;
  try {
    const nomes = arquivosDo(kit);
    const buffers = await Promise.all(nomes.map((a) => decodificar(c, a)));
    return Object.fromEntries(nomes.map((a, i) => [a, buffers[i]]));
  } catch {
    return null;
  }
}

// ---------- tocar ----------
const cents = (c: number) => 2 ** (c / 1200);
const semi = (s: number) => 2 ** (s / 12);

function tocarBuffer(
  c: BaseAudioContext,
  destino: AudioNode,
  buffer: AudioBuffer,
  t: number,
  taxa: number,
  volume: number,
  soando: number, // por quanto tempo deixa soar antes de sumir
) {
  const fonte = c.createBufferSource();
  fonte.buffer = buffer;
  fonte.playbackRate.value = taxa;
  const g = c.createGain();
  const fim = t + Math.min(soando, buffer.duration / taxa);
  g.gain.setValueAtTime(volume, t);
  g.gain.setValueAtTime(volume, Math.max(t, fim - 0.5));
  g.gain.linearRampToValueAtTime(0.0001, fim);
  fonte.connect(g).connect(destino);
  fonte.start(t);
  fonte.stop(fim + 0.02);
}

// Toca a nota pedida usando a gravação mais próxima (ajustando o tom)
function nota(c: BaseAudioContext, destino: AudioNode, kit: Kit, buffers: BuffersKit, t: number, alvoHz: number, volume: number, soando: number) {
  let melhor = kit.notas[0];
  for (const n of kit.notas) {
    if (Math.abs(Math.log2(alvoHz / n.f0)) < Math.abs(Math.log2(alvoHz / melhor.f0))) melhor = n;
  }
  tocarBuffer(c, destino, buffers[melhor.arquivo], t, alvoHz / melhor.f0, volume, soando);
}

// Pequena variação humana (±7 ms), igual alguém tocando
const humano = (acaso: () => number) => (acaso() - 0.5) * 0.014;

export function somAmostra(
  c: BaseAudioContext,
  destino: AudioNode,
  t: number,
  instrumento: string,
  buffers: BuffersKit,
  degrau: number,
  pendente: boolean,
  acaso: () => number = Math.random,
) {
  const kit = KITS[instrumento];
  if (!kit) return;
  const saida = c.createGain();
  saida.gain.value = kit.ganho;
  saida.connect(destino);

  if (pendente) {
    const [a, b] = kit.pendente;
    nota(c, saida, kit, buffers, t, kit.base * semi(a), 0.8, 1.6);
    nota(c, saida, kit, buffers, t + 0.14, kit.base * semi(b), 0.75, 1.8);
    return;
  }

  const sobe = SUBIDA[Math.min(Math.max(degrau, 0), SUBIDA.length - 1)];
  kit.arpejo.forEach((n, i) => {
    nota(c, saida, kit, buffers, t + i * kit.passo + humano(acaso), kit.base * semi(n + sobe), 0.5 + i * 0.07, 1.4);
  });
  // Final: o acorde (no cavaco, do 3º show seguido em diante, a batida de samba)
  const final = degrau >= 2 && kit.batida ? kit.batida : kit.acorde;
  const quando = t + kit.arpejo.length * kit.passo + 0.02;
  tocarBuffer(c, saida, buffers[final.arquivo], quando, semi(sobe) / cents(final.correcao), 0.95, final === kit.batida ? 3.2 : 2.6);
}
