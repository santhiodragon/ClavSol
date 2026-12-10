// Datas no formato "AAAA-MM-DD" e sempre no fuso de São Paulo.
// (O servidor da Vercel roda em outro fuso; por isso nada aqui usa o
// relógio local do servidor.)

const FUSO = "America/Sao_Paulo";

// Hoje em São Paulo, ex.: "2026-12-08"
export function hojeSP(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: FUSO }).format(new Date());
}

// "2026-12" do mês atual em São Paulo
export function mesAtualSP(): string {
  return hojeSP().slice(0, 7);
}

export function ehDataValida(texto: string | undefined | null): texto is string {
  if (!texto || !/^\d{4}-\d{2}-\d{2}$/.test(texto)) return false;
  const [a, m, d] = texto.split("-").map(Number);
  const data = new Date(Date.UTC(a, m - 1, d));
  return data.getUTCFullYear() === a && data.getUTCMonth() === m - 1 && data.getUTCDate() === d;
}

export function ehMesValido(texto: string | undefined | null): texto is string {
  if (!texto || !/^\d{4}-\d{2}$/.test(texto)) return false;
  const mes = Number(texto.slice(5));
  const ano = Number(texto.slice(0, 4));
  return mes >= 1 && mes <= 12 && ano >= 2000 && ano <= 2100;
}

function paraData(texto: string): Date {
  const [a, m, d] = texto.split("-").map(Number);
  return new Date(Date.UTC(a, m - 1, d ?? 1));
}

function paraTexto(data: Date): string {
  return data.toISOString().slice(0, 10);
}

export function somarDias(texto: string, dias: number): string {
  const data = paraData(texto);
  data.setUTCDate(data.getUTCDate() + dias);
  return paraTexto(data);
}

// "2026-12" + 1 → "2027-01"
export function somarMeses(mes: string, quantidade: number): string {
  const data = paraData(`${mes}-01`);
  data.setUTCMonth(data.getUTCMonth() + quantidade);
  return paraTexto(data).slice(0, 7);
}

export function primeiroDia(mes: string): string {
  return `${mes}-01`;
}

export function ultimoDia(mes: string): string {
  return somarDias(primeiroDia(somarMeses(mes, 1)), -1);
}

// Grade do calendário: semanas de domingo a sábado.
// Dias fora do mês viram null (casas vazias).
export function gradeDoMes(mes: string): (string | null)[][] {
  const inicio = paraData(primeiroDia(mes));
  const totalDias = Number(ultimoDia(mes).slice(8));
  const vaziosAntes = inicio.getUTCDay(); // 0 = domingo

  const casas: (string | null)[] = Array(vaziosAntes).fill(null);
  for (let dia = 1; dia <= totalDias; dia++) {
    casas.push(`${mes}-${String(dia).padStart(2, "0")}`);
  }
  while (casas.length % 7 !== 0) casas.push(null);

  const semanas: (string | null)[][] = [];
  for (let i = 0; i < casas.length; i += 7) semanas.push(casas.slice(i, i + 7));
  return semanas;
}

const formatador = (opcoes: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", ...opcoes });

// "dez"
export function mesCurto(mes: string): string {
  return formatador({ month: "short" }).format(paraData(`${mes}-01`)).replace(".", "");
}

// "dezembro de 2026"
export function nomeDoMes(mes: string): string {
  return formatador({ month: "long", year: "numeric" }).format(paraData(`${mes}-01`));
}

// "sábado, 19 de dezembro"
export function dataPorExtenso(texto: string): string {
  return formatador({ weekday: "long", day: "numeric", month: "long" }).format(paraData(texto));
}

// "sáb, 19/12"
export function dataCurta(texto: string): string {
  const data = paraData(texto);
  const semana = formatador({ weekday: "short" }).format(data).replace(".", "");
  return `${semana}, ${texto.slice(8)}/${texto.slice(5, 7)}`;
}

// "19 de dezembro" (para leitores de tela)
export function diaEMes(texto: string): string {
  return formatador({ day: "numeric", month: "long" }).format(paraData(texto));
}

// "21:00:00" → "21h", "21:30:00" → "21h30"
export function formatarHora(hora: string | null): string | null {
  if (!hora) return null;
  const [h, m] = hora.split(":");
  return m === "00" ? `${Number(h)}h` : `${Number(h)}h${m}`;
}

// Há quantos dias (inteiros) aconteceu um momento
export function diasDesde(momentoISO: string | null): number | null {
  if (!momentoISO) return null;
  const ms = Date.now() - new Date(momentoISO).getTime();
  return Math.max(0, Math.floor(ms / 86_400_000));
}

// Texto do selo "agenda atualizada…" e se ela é recente (até 14 dias)
export function descreverAtualizacao(momentoISO: string | null): {
  texto: string;
  recente: boolean;
} {
  const dias = diasDesde(momentoISO);
  if (dias === null) return { texto: "Agenda nunca atualizada", recente: false };
  const texto =
    dias === 0
      ? "Agenda atualizada hoje"
      : dias === 1
        ? "Agenda atualizada ontem"
        : `Agenda atualizada há ${dias} dias`;
  return { texto, recente: dias <= 14 };
}

// Confere "HH:MM" (ou "HH:MM:SS")
export function ehHoraValida(texto: string | undefined | null): texto is string {
  return Boolean(texto && /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(texto));
}

// "21:00", "23:00" → "das 21h às 23h"; só início → "a partir das 21h"
export function faixaHorario(inicio: string | null, fim: string | null): string | null {
  const i = formatarHora(inicio);
  if (!i) return null;
  const f = formatarHora(fim);
  return f ? `das ${i} às ${f}` : `a partir das ${i}`;
}
