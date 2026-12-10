// Som da abertura: uma corda grave de baixo sendo tocada, sintetizada na hora
// (sem arquivo de áudio para baixar).
//
// Importante: celulares e navegadores bloqueiam som automático até a pessoa
// tocar na tela. Então o som toca sozinho só onde o navegador deixa; onde não
// deixa, ele toca no primeiro toque na tela durante a abertura.
// No iPhone, com a chave do silencioso ligada, o som não sai (regra do iOS).

import { sonsLigados } from "@/lib/sons";

const NOTA_HZ = 65.41; // Dó grave (C2: 3ª casa da corda Lá do baixo), afinação A=440
const DURACAO = 2.6; // segundos
const VOLUME = 0.55;

// Gera a onda: soma de harmônicos que somem em tempos diferentes (os agudos
// morrem rápido, o grave segura), com um ataque curto de dedo na corda.
function gerarCorda(taxa: number): Float32Array<ArrayBuffer> {
  const n = Math.floor(taxa * DURACAO);
  const dados = new Float32Array(n);
  const posicaoDedo = 0.22; // onde o dedo puxa a corda (muda o timbre)
  for (let h = 1; h <= 12; h++) {
    const amp = Math.abs(Math.sin(Math.PI * h * posicaoDedo)) / Math.pow(h, 1.1);
    const freq = NOTA_HZ * h * (1 + 0.00004 * h * h); // desvio mínimo, só para soar como corda real
    const queda = 1.9 / (1 + 0.55 * (h - 1)); // segundos até cair bastante
    const w = (2 * Math.PI * freq) / taxa;
    for (let i = 0; i < n; i++) {
      dados[i] += amp * Math.sin(w * i) * Math.exp(-i / taxa / queda);
    }
  }
  // Ataque (5 ms) e normalização
  let pico = 0;
  const ataque = taxa * 0.005;
  for (let i = 0; i < n; i++) {
    if (i < ataque) dados[i] *= i / ataque;
    pico = Math.max(pico, Math.abs(dados[i]));
  }
  for (let i = 0; i < n; i++) dados[i] = (dados[i] / pico) * VOLUME;
  // Fim suave (sem estalo)
  const fim = Math.floor(taxa * 0.3);
  for (let i = 0; i < fim; i++) dados[n - 1 - i] *= i / fim;
  return dados;
}

export function criarSomBaixo() {
  // Sons desligados no Perfil: abertura fica muda (e sem "toque para ouvir")
  if (!sonsLigados()) return { tocar: () => {}, pode: () => false, fechar: () => {} };
  let ctx: AudioContext | null = null;
  let tocado = false;
  let aberto = true; // depois que a abertura acaba, não toca mais
  try {
    ctx = new AudioContext();
  } catch {
    return { tocar: () => {}, pode: () => false, fechar: () => {} };
  }

  function soar() {
    if (!ctx || tocado || !aberto) return;
    tocado = true;
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * DURACAO), ctx.sampleRate);
    buffer.copyToChannel(gerarCorda(ctx.sampleRate), 0);
    // Filtro que "fecha" o brilho, como uma corda de baixo de verdade
    const filtro = ctx.createBiquadFilter();
    filtro.type = "lowpass";
    filtro.frequency.setValueAtTime(2200, ctx.currentTime);
    filtro.frequency.exponentialRampToValueAtTime(380, ctx.currentTime + 1.2);
    const fonte = ctx.createBufferSource();
    fonte.buffer = buffer;
    fonte.connect(filtro).connect(ctx.destination);
    fonte.start();
  }

  return {
    // Tenta tocar. Se o navegador ainda bloqueia o som, não faz nada
    // (chame de novo num toque na tela, que aí libera).
    tocar() {
      if (!ctx || tocado) return;
      if (ctx.state === "running") return soar();
      ctx.resume().then(() => {
        if (ctx?.state === "running") soar();
      }, () => {});
    },
    // Ainda dá para tocar? (falso se já tocou ou se a abertura acabou)
    pode: () => ctx !== null && !tocado && aberto,
    fechar() {
      aberto = false;
      // Espera o som terminar antes de liberar o áudio
      setTimeout(() => ctx?.close().catch(() => {}), DURACAO * 1000 + 200);
    },
  };
}
