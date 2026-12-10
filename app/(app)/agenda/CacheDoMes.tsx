"use client";

import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { mesCurto } from "@/lib/datas";
import { formatarReais } from "@/lib/dinheiro";
import type { Evento, ResumoFinanceiro } from "@/lib/tipos";
import { marcarRecebido } from "./actions";

// CONTADOR DO CACHÊ
// Fechado: uma linha com o total confirmado do mês da tela.
// Aberto (ao tocar): show por show, "já recebi", comparação com o mês
// anterior, média dos últimos meses (mini gráfico), média por show, maior
// cachê e quanto falta receber. Tudo automático, só o dono da agenda vê.

// "R$ 775,00" → "R$ 775" quando não tem centavos
function reais(centavos: number) {
  return formatarReais(centavos).replace(/,00$/, "");
}

type Props = { eventos: Evento[]; nomeMes: string; mes: string; hoje: string; resumo: ResumoFinanceiro };

export function CacheDoMes({ eventos, nomeMes, mes, hoje, resumo }: Props) {
  const [aberto, setAberto] = useState(false);
  const [, iniciar] = useTransition();
  // Marca "recebi" na hora (o servidor confirma por trás)
  const [recebidos, marcarNaTela] = useOptimistic(
    new Map(eventos.map((e) => [e.id, e.recebido])),
    (atual, [id, valor]: [string, boolean]) => new Map(atual).set(id, valor),
  );

  const validos = eventos.filter((e) => e.status !== "cancelado");
  if (validos.length === 0 && resumo.faltaReceber.total === 0) return null;

  const confirmados = validos.filter((e) => e.status === "confirmado");
  const pendentes = validos.filter((e) => e.status === "pendente");
  const soma = (lista: Evento[]) => lista.reduce((total, e) => total + (e.cache_centavos ?? 0), 0);
  const total = soma(confirmados);
  const aConfirmar = soma(pendentes);
  const semCache = validos.filter((e) => e.cache_centavos === null);

  // Comparação e médias (últimos 6 meses, contando a partir do 1º mês com show)
  const meses = resumo.meses;
  const anterior = meses[meses.length - 2]?.total ?? 0;
  const diferenca = total - anterior;
  const primeiroComShow = meses.findIndex((m) => m.shows > 0);
  const mesesContados = primeiroComShow === -1 ? [] : meses.slice(primeiroComShow);
  const somaPeriodo = mesesContados.reduce((s, m) => s + m.total, 0);
  const showsPeriodo = mesesContados.reduce((s, m) => s + m.shows, 0);
  const mediaMes = mesesContados.length ? Math.round(somaPeriodo / mesesContados.length) : 0;
  const mediaShow = showsPeriodo ? Math.round(somaPeriodo / showsPeriodo) : 0;
  const maiorBarra = Math.max(...meses.map((m) => m.total), 1);

  const detalhes = [
    `${confirmados.length} ${confirmados.length === 1 ? "show confirmado" : "shows confirmados"}`,
    aConfirmar > 0 ? `+ ${reais(aConfirmar)} a confirmar` : null,
    semCache.length > 0 ? `${semCache.length} sem cachê` : null,
  ].filter(Boolean);

  function alternarRecebido(evento: Evento) {
    const novo = !recebidos.get(evento.id);
    iniciar(async () => {
      marcarNaTela([evento.id, novo]);
      await marcarRecebido(evento.id, novo);
    });
  }

  return (
    <section aria-label={`Cachê de ${nomeMes}`} className="rounded-2xl border border-borda bg-cartao">
      <button
        type="button"
        onClick={() => setAberto((a) => !a)}
        aria-expanded={aberto}
        className="flex w-full items-center gap-3 px-4 py-3 text-left"
      >
        <span
          aria-hidden="true"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-destaque/15 text-destaque"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M12 3v18M16.5 7.5c-.8-1.3-2.4-2-4.5-2-2.6 0-4.3 1.3-4.3 3.1 0 4.4 9 2.4 9 6.9 0 1.9-1.8 3.2-4.7 3.2-2.3 0-4-.8-4.9-2.3" />
          </svg>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm text-suave first-letter:uppercase">
            Cachê de {nomeMes.replace(/ de \d{4}$/, "")}
          </span>
          <span className="block text-xs leading-snug text-suave">{detalhes.join(" · ")}</span>
        </span>
        <span className="shrink-0 text-lg font-semibold text-destaque">{reais(total)}</span>
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
          className={`shrink-0 text-suave transition-transform ${aberto ? "rotate-180" : ""}`}
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>

      {aberto && (
        <div className="space-y-5 border-t border-borda px-4 pb-5 pt-4">
          {/* Falta receber (shows já tocados) */}
          {resumo.faltaReceber.total > 0 && (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-perigo/40 bg-perigo/10 px-3 py-2.5 text-sm">
              <span>
                Falta receber
                <span className="block text-xs text-suave">
                  {resumo.faltaReceber.shows} {resumo.faltaReceber.shows === 1 ? "show já tocado" : "shows já tocados"}
                </span>
              </span>
              <span className="font-semibold text-perigo">{reais(resumo.faltaReceber.total)}</span>
            </div>
          )}

          {/* Show por show */}
          {validos.length > 0 && (
            <div>
              <h3 className="text-xs uppercase tracking-wider text-suave">De onde vem</h3>
              <ul className="mt-2 divide-y divide-borda">
                {validos.map((e) => {
                  const pendente = e.status === "pendente";
                  const recebido = recebidos.get(e.id) ?? false;
                  return (
                    <li key={e.id} className="flex items-center gap-3 py-2.5">
                      <span className="w-10 shrink-0 text-xs text-suave">{`${e.data.slice(8, 10)}/${e.data.slice(5, 7)}`}</span>
                      <Link href={`/agenda/evento/${e.id}`} className="min-w-0 flex-1 truncate text-sm">
                        {e.titulo}
                        {pendente && <span className="ml-1.5 text-xs text-suave">(pendente)</span>}
                      </Link>
                      <span className={`shrink-0 text-sm font-medium ${pendente ? "text-suave" : ""}`}>
                        {e.cache_centavos === null ? "—" : reais(e.cache_centavos)}
                      </span>
                      {!pendente && e.cache_centavos !== null ? (
                        <button
                          type="button"
                          onClick={() => alternarRecebido(e)}
                          aria-pressed={recebido}
                          title={recebido ? "Cachê recebido" : e.data < hoje ? "Ainda não recebi" : "A receber"}
                          className={`shrink-0 rounded-full border px-2.5 py-1 text-xs ${
                            recebido
                              ? "border-livre/50 bg-livre/10 text-livre"
                              : e.data < hoje
                                ? "border-perigo/50 text-perigo"
                                : "border-borda text-suave"
                          }`}
                        >
                          {recebido ? "✓ Recebi" : "Recebi?"}
                        </button>
                      ) : (
                        <span className="w-[62px] shrink-0" />
                      )}
                    </li>
                  );
                })}
              </ul>
              {semCache.length > 0 && (
                <p className="mt-2 text-xs text-suave">
                  Toque num show sem cachê (—) para completar: as médias ficam mais certas.
                </p>
              )}
            </div>
          )}

          {/* Comparação com o mês anterior */}
          <p className="text-sm">
            {diferenca === 0 ? (
              <span className="text-suave">Igual ao mês passado.</span>
            ) : (
              <>
                <span className={diferenca > 0 ? "text-livre" : "text-perigo"}>
                  {diferenca > 0 ? "↑" : "↓"} {reais(Math.abs(diferenca))}
                </span>{" "}
                <span className="text-suave">
                  {diferenca > 0 ? "a mais" : "a menos"} que {mesCurto(meses[meses.length - 2].mes)}
                </span>
              </>
            )}
          </p>

          {/* Mini gráfico: 6 meses */}
          <div>
            <h3 className="text-xs uppercase tracking-wider text-suave">Últimos 6 meses</h3>
            <div className="mt-3 flex h-24 items-end gap-2" role="img" aria-label="Cachê confirmado por mês">
              {meses.map((m) => (
                <div key={m.mes} className="flex flex-1 flex-col items-center gap-1.5">
                  <div
                    className={`w-full rounded-md ${m.mes === mes ? "bg-destaque" : "bg-borda"}`}
                    style={{ height: `${Math.max(4, (m.total / maiorBarra) * 72)}px` }}
                    title={reais(m.total)}
                  />
                  <span className={`text-[11px] ${m.mes === mes ? "text-destaque" : "text-suave"}`}>
                    {mesCurto(m.mes)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Números do período */}
          <dl className="grid grid-cols-3 gap-2 text-center">
            <Numero rotulo="Média por mês" valor={reais(mediaMes)} />
            <Numero rotulo="Média por show" valor={reais(mediaShow)} />
            <Numero rotulo="Maior cachê" valor={reais(resumo.maiorCache)} />
          </dl>
        </div>
      )}
    </section>
  );
}

function Numero({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div className="rounded-xl bg-fundo/50 px-2 py-2.5">
      <dt className="text-[11px] leading-tight text-suave">{rotulo}</dt>
      <dd className="mt-1 text-sm font-semibold">{valor}</dd>
    </div>
  );
}
