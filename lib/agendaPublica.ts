// Agenda "pública" de um músico: o que os outros podem ver.
// Só horários ocupados — nunca o nome do evento, o local ou o cachê.
//  - Evento confirmado → "Evento fechado"
//  - Evento pendente   → "Horário reservado"
//  - Dia bloqueado     → só "bloqueado" (o dia nem abre)
import { dataPorExtenso, formatarHora, hojeSP, somarDias } from "@/lib/datas";

// Como vem do banco (agenda_do_musico / agenda_compartilhada)
export type LinhaAgenda = {
  dia: string;
  bloqueado: boolean;
  inicio: string | null;
  fim: string | null;
  status: string | null;
};

export type Horario = { inicio: string | null; fim: string | null; confirmado: boolean };
export type DiaAgenda = { bloqueado: boolean; horarios: Horario[] };
export type SituacaoDia = "livre" | "parcial" | "ocupado" | "bloqueado";

export function montarDias(linhas: LinhaAgenda[]): Record<string, DiaAgenda> {
  const dias: Record<string, DiaAgenda> = {};
  for (const l of linhas) {
    const d = (dias[l.dia] ??= { bloqueado: false, horarios: [] });
    if (l.bloqueado) d.bloqueado = true;
    else d.horarios.push({ inicio: l.inicio, fim: l.fim, confirmado: l.status !== "pendente" });
  }
  return dias;
}

export function situacaoDoDia(d: DiaAgenda | undefined): SituacaoDia {
  if (!d) return "livre";
  if (d.bloqueado) return "bloqueado";
  if (d.horarios.length === 0) return "livre";
  // Evento sem horário = o dia todo
  return d.horarios.some((h) => !h.inicio) ? "ocupado" : "parcial";
}

// "12h às 15h", "a partir das 21h", "horário não informado"
export function textoHorario(h: Horario): string {
  const i = formatarHora(h.inicio);
  const f = formatarHora(h.fim);
  if (!i) return "dia todo";
  return f ? `${i} às ${f}` : `a partir das ${i}`;
}

// Quantos dias têm algum horário livre nos próximos N dias (para o cartão do link)
export function diasLivres(dias: Record<string, DiaAgenda>, quantos = 30): number {
  const hoje = hojeSP();
  let n = 0;
  for (let i = 0; i < quantos; i++) {
    const s = situacaoDoDia(dias[somarDias(hoje, i)]);
    if (s === "livre" || s === "parcial") n++;
  }
  return n;
}

// ---------------------------------------------------------------------
// Resposta pronta para "tá livre dia X?" — escrita como gente, não robô.
// O link vai de brinde no fim, nunca sozinho.
// ---------------------------------------------------------------------
function juntar(partes: string[]) {
  if (partes.length <= 1) return partes.join("");
  return `${partes.slice(0, -1).join(", ")} e ${partes[partes.length - 1]}`;
}

export function mensagemDoDia(dia: string, d: DiaAgenda | undefined, link: string): string {
  const semana = dataPorExtenso(dia).split(",")[0].replace("-feira", ""); // "sábado", "segunda"
  const quando = `Dia ${dia.slice(8)}/${dia.slice(5, 7)} (${semana})`;
  const situacao = situacaoDoDia(d);

  if (situacao === "livre") {
    return `Opa! ${quando} tô livre sim 👍\n\nSe precisar de outra data, minhas datas livres tão aqui: ${link}`;
  }
  if (situacao === "bloqueado" || situacao === "ocupado") {
    return `Opa! ${quando} infelizmente já tô fechado 😕\n\nMas dá uma olhada nas minhas outras datas livres: ${link}`;
  }
  const ocupados = juntar(
    d!.horarios.map((h) => (h.fim ? `das ${textoHorario(h)}` : textoHorario(h))),
  );
  return `Opa! ${quando} tenho compromisso ${ocupados}, fora isso tô livre 👍\n\nMinhas outras datas livres tão aqui: ${link}`;
}

export function mensagemAgenda(link: string): string {
  return `Minhas datas livres tão aqui, é só escolher o dia e me chamar 👇\n${link}`;
}
