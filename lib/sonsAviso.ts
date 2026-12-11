// Sons dos AVISOS (sintetizados, sem arquivo de áudio).
//
// O navegador não deixa trocar o som da notificação em si (Android e
// iPhone usam o som padrão do celular). Então o "som do Tá Livre?" entra
// em dois momentos que a gente controla:
//
//  - somAvisoChegou: o aviso chega com o app ABERTO → "plim-plim" de sino
//    subindo (curto e brilhante). Urgente: três notas que sobem, duas vezes.
//  - somAvisoAberto: a pessoa TOCA no aviso e o app abre → recompensa:
//    arpejo maior subindo até a oitava, com brilho no fim (a mesma família
//    do som de "show confirmado", para o cérebro ligar aviso = coisa boa).

import { envelope, estalo, semitons } from "@/lib/somBase";

export type CategoriaAviso = "vespera" | "agenda" | "chamada" | "urgente" | "teste";

const MI5 = 659.25; // nota base (Mi), brilhante sem ser estridente

// Sino FM: "ding" brilhante que vai ficando redondo
function sino(c: BaseAudioContext, saida: AudioNode, t: number, freq: number, volume: number, duracao = 0.9) {
  const portadora = c.createOscillator();
  portadora.type = "sine";
  portadora.frequency.value = freq;

  const modulador = c.createOscillator();
  modulador.type = "sine";
  modulador.frequency.value = freq * 3.5; // parcial "inarmônico" = cara de sino
  const indice = c.createGain();
  indice.gain.setValueAtTime(freq * 1.6, t);
  indice.gain.exponentialRampToValueAtTime(freq * 0.05, t + duracao * 0.6);
  modulador.connect(indice).connect(portadora.frequency);

  // Oitava baixinha por baixo dá corpo
  const corpo = c.createOscillator();
  corpo.type = "triangle";
  corpo.frequency.value = freq / 2;
  const gCorpo = envelope(c, t, volume * 0.25, duracao * 0.5, 0.004);

  const g = envelope(c, t, volume, duracao, 0.003);
  portadora.connect(g).connect(saida);
  corpo.connect(gCorpo).connect(saida);
  for (const o of [portadora, modulador, corpo]) {
    o.start(t);
    o.stop(t + duracao + 0.05);
  }
}

// Brilho: chiadinho agudo bem curto (o "sparkle")
function brilho(c: BaseAudioContext, saida: AudioNode, t: number, volume: number) {
  for (let i = 0; i < 4; i++) estalo(c, saida, t + i * 0.045, 9000 + i * 900, 8, volume * (1 - i * 0.2), 0.05, "bandpass");
}

// Saída com um eco curto (dá sensação de "espaço", mais caro)
function comEco(c: BaseAudioContext, destino: AudioNode) {
  const entrada = c.createGain();
  const atraso = c.createDelay(1);
  atraso.delayTime.value = 0.14;
  const volta = c.createGain();
  volta.gain.value = 0.22;
  const filtro = c.createBiquadFilter();
  filtro.type = "lowpass";
  filtro.frequency.value = 3500;
  entrada.connect(destino);
  entrada.connect(atraso).connect(filtro).connect(volta).connect(destino);
  volta.connect(atraso);
  return entrada;
}

export function somAvisoChegou(c: BaseAudioContext, destino: AudioNode, t: number, categoria: CategoriaAviso) {
  const saida = comEco(c, destino);
  if (categoria === "urgente") {
    // Si → Mi → Sol# (sobe), duas vezes, a 2ª mais forte
    for (const [rodada, vol] of [
      [0, 0.16],
      [0.42, 0.2],
    ] as const) {
      [-5, 0, 4].forEach((n, i) => sino(c, saida, t + rodada + i * 0.085, semitons(MI5, n + 5), vol, 0.5));
    }
    brilho(c, saida, t + 0.68, 0.05);
    return;
  }
  // "Plim-plim": Mi → Si (quinta subindo)
  sino(c, saida, t, MI5, 0.17, 0.7);
  sino(c, saida, t + 0.11, semitons(MI5, 7), 0.2, 1.0);
  brilho(c, saida, t + 0.13, 0.04);
}

export function somAvisoAberto(c: BaseAudioContext, destino: AudioNode, t: number, categoria: CategoriaAviso) {
  const saida = comEco(c, destino);
  const forte = categoria === "chamada" || categoria === "urgente";
  // Arpejo maior subindo: Dó Mi Sol Dó (chamada vai até o Mi de cima)
  const notas = forte ? [0, 4, 7, 12, 16] : [0, 4, 7, 12];
  const base = 523.25; // Dó5
  notas.forEach((n, i) => {
    const ultima = i === notas.length - 1;
    sino(c, saida, t + i * 0.07, semitons(base, n), ultima ? 0.2 : 0.13, ultima ? 1.3 : 0.6);
  });
  // Acorde segurando por baixo, bem suave (sensação de "chegou")
  [0, 4, 7].forEach((n) => {
    const o = c.createOscillator();
    o.type = "triangle";
    o.frequency.value = semitons(base / 2, n);
    const g = c.createGain();
    const ti = t + notas.length * 0.07;
    g.gain.setValueAtTime(0.0001, ti - 0.05);
    g.gain.linearRampToValueAtTime(0.035, ti + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, ti + 1.2);
    o.connect(g).connect(saida);
    o.start(ti - 0.05);
    o.stop(ti + 1.25);
  });
  brilho(c, saida, t + notas.length * 0.07, 0.06);
}
