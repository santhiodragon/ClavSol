// "Show que repete": gera as datas de uma série (ex.: toda sexta até março).
// Usado no formulário (para mostrar "vai criar N shows") e no servidor.
import { ehDataValida, somarDias } from "@/lib/datas";

export type Repeticao = "nao" | "semanal" | "quinzenal" | "mensal";

export const MAX_REPETICOES = 26; // no máximo ~6 meses de "toda semana"
export const MAX_DIAS_SERIE = 183; // a série vai até, no máximo, 6 meses depois

// Mesmo dia do mês, N meses depois. Dia 31 em mês curto → último dia do mês.
function somarMesesMesmoDia(data: string, meses: number) {
  const [a, m, d] = data.split("-").map(Number);
  const alvo = new Date(Date.UTC(a, m - 1 + meses, 1));
  const ultimo = new Date(Date.UTC(alvo.getUTCFullYear(), alvo.getUTCMonth() + 1, 0)).getUTCDate();
  alvo.setUTCDate(Math.min(d, ultimo));
  return alvo.toISOString().slice(0, 10);
}

export function datasDaSerie(primeira: string, repetir: Repeticao, ate: string): string[] {
  if (!ehDataValida(primeira)) return [];
  if (repetir === "nao" || !ehDataValida(ate) || ate < primeira) return [primeira];
  const limite = [ate, somarDias(primeira, MAX_DIAS_SERIE)].sort()[0];
  const datas: string[] = [];
  for (let i = 0; datas.length < MAX_REPETICOES; i++) {
    const data =
      repetir === "mensal"
        ? somarMesesMesmoDia(primeira, i)
        : somarDias(primeira, i * (repetir === "semanal" ? 7 : 14));
    if (data > limite) break;
    datas.push(data);
  }
  return datas;
}
