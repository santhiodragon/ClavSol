// Peças básicas usadas por todos os sons do app (sem estado, sem contexto
// próprio): ruído, envelope, estalo e conta de semitons.

let ruido: AudioBuffer | null = null;

export function bufferDeRuido(c: BaseAudioContext) {
  if (ruido && ruido.sampleRate === c.sampleRate) return ruido;
  const b = c.createBuffer(1, Math.floor(c.sampleRate * 0.5), c.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  ruido = b;
  return b;
}

// Envelope: sobe rápido até `pico` e cai até sumir em `queda` segundos
export function envelope(c: BaseAudioContext, t: number, pico: number, queda: number, ataque = 0.002) {
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(Math.max(pico, 0.0002), t + ataque);
  g.gain.exponentialRampToValueAtTime(0.0001, t + ataque + queda);
  return g;
}

// Envelope "sustentado" (sopros, voz, arco): sobe, segura e solta
export function envelopeSustentado(
  c: BaseAudioContext,
  t: number,
  pico: number,
  dur: number,
  ataque: number,
  soltura: number,
) {
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(pico, t + ataque);
  g.gain.setValueAtTime(pico, t + Math.max(ataque, dur - soltura));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  return g;
}

// Ruído filtrado curto (estalos, ataques, chiados)
export function estalo(
  c: BaseAudioContext,
  saida: AudioNode,
  t: number,
  freq: number,
  q: number,
  pico: number,
  queda: number,
  tipo: BiquadFilterType = "bandpass",
) {
  const fonte = c.createBufferSource();
  fonte.buffer = bufferDeRuido(c);
  const filtro = c.createBiquadFilter();
  filtro.type = tipo;
  filtro.frequency.value = freq;
  filtro.Q.value = q;
  const g = envelope(c, t, pico, queda, 0.001);
  fonte.connect(filtro).connect(g).connect(saida);
  fonte.start(t, Math.random() * 0.3);
  fonte.stop(t + queda + 0.02);
}

export const semitons = (base: number, n: number) => base * 2 ** (n / 12);
