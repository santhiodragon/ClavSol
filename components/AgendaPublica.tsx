"use client";

import Link from "next/link";
import { useState } from "react";
import { type DiaAgenda, situacaoDoDia, textoHorario } from "@/lib/agendaPublica";
import { dataPorExtenso, gradeDoMes, nomeDoMes } from "@/lib/datas";
import { toque } from "@/lib/sons";

// Agenda de um músico do jeito que OS OUTROS veem: mês com setas e dias
// clicáveis. Tocar num dia mostra os horários fechados (sem nome do
// evento, local ou cachê). Dia bloqueado não abre. Usada no perfil dentro
// do app e na página do link compartilhado.

const SEMANA = ["D", "S", "T", "Q", "Q", "S", "S"];

type Props = {
  mes: string; // "AAAA-MM"
  hoje: string;
  dias: Record<string, DiaAgenda>;
  hrefAnterior: string | null; // mês anterior (null = não dá para voltar)
  hrefProximo: string | null;
  diaInicial?: string | null; // ex.: a data que a pessoa buscou
  atualizacao: { texto: string; recente: boolean };
  // Botão do dia: "{dia}" no endereço vira a data escolhida
  contato?: { modelo: string; rotulo: string } | null;
};

const ESTILO: Record<string, string> = {
  livre: "border border-livre/50 text-livre",
  parcial: "border border-dashed border-destaque/70 text-destaque",
  ocupado: "bg-borda/70 text-texto/80",
  bloqueado: "bg-borda text-suave line-through",
};

export function AgendaPublica({ mes, hoje, dias, hrefAnterior, hrefProximo, diaInicial, atualizacao, contato }: Props) {
  const inicial =
    diaInicial && diaInicial.startsWith(mes) && diaInicial >= hoje && situacaoDoDia(dias[diaInicial]) !== "bloqueado"
      ? diaInicial
      : null;
  const [escolhido, setEscolhido] = useState<string | null>(inicial);
  const dia = escolhido ? dias[escolhido] : undefined;
  const situacao = situacaoDoDia(dia);

  function escolher(d: string) {
    toque();
    setEscolhido(escolhido === d ? null : d);
  }

  return (
    <section className="rounded-2xl border border-borda bg-cartao p-4" aria-label="Agenda">
      {/* Mês e setas */}
      <div className="flex items-center justify-between">
        {hrefAnterior ? (
          <Link href={hrefAnterior} scroll={false} aria-label="Mês anterior" className="flex h-10 w-10 items-center justify-center rounded-full text-2xl hover:bg-fundo/60">
            ‹
          </Link>
        ) : (
          <span className="h-10 w-10" aria-hidden="true" />
        )}
        <h2 className="font-semibold first-letter:uppercase">{nomeDoMes(mes)}</h2>
        {hrefProximo ? (
          <Link href={hrefProximo} scroll={false} aria-label="Próximo mês" className="flex h-10 w-10 items-center justify-center rounded-full text-2xl hover:bg-fundo/60">
            ›
          </Link>
        ) : (
          <span className="h-10 w-10" aria-hidden="true" />
        )}
      </div>
      <p className="mt-1 flex items-center justify-center gap-2 text-xs text-suave">
        <span aria-hidden="true" className={`h-2 w-2 rounded-full ${atualizacao.recente ? "bg-livre" : "bg-borda"}`} />
        {atualizacao.texto}
      </p>

      {/* Grade */}
      <div className="mt-3 grid grid-cols-7 gap-1 text-center">
        {SEMANA.map((letra, i) => (
          <span key={i} aria-hidden="true" className="pb-1 text-xs text-suave">
            {letra}
          </span>
        ))}
        {gradeDoMes(mes)
          .flat()
          .map((d, i) => {
            if (!d) return <span key={`v${i}`} />;
            const s = situacaoDoDia(dias[d]);
            const passado = d < hoje;
            const numero = Number(d.slice(8));
            if (passado || s === "bloqueado") {
              return (
                <span
                  key={d}
                  aria-label={passado ? undefined : `${numero}: bloqueado`}
                  className={`flex aspect-square items-center justify-center rounded-lg text-sm ${passado ? "opacity-25" : ESTILO.bloqueado}`}
                >
                  {numero}
                </span>
              );
            }
            return (
              <button
                key={d}
                type="button"
                data-sem-som
                onClick={() => escolher(d)}
                aria-pressed={escolhido === d}
                aria-label={`${dataPorExtenso(d)}: ${s === "livre" ? "livre" : s === "parcial" ? "livre em parte do dia" : "ocupado"}`}
                className={`flex aspect-square items-center justify-center rounded-lg text-sm font-medium motion-safe:transition-transform active:scale-90 ${ESTILO[s]} ${
                  escolhido === d ? "ring-2 ring-destaque ring-offset-2 ring-offset-cartao" : ""
                } ${d === hoje ? "underline decoration-2 underline-offset-4" : ""}`}
              >
                {numero}
              </button>
            );
          })}
      </div>

      {/* Legenda */}
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-suave" aria-label="Legenda">
        <li className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded border border-livre/50" aria-hidden="true" /> Livre
        </li>
        <li className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded border border-dashed border-destaque/70" aria-hidden="true" /> Parte do dia
        </li>
        <li className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded bg-borda/70" aria-hidden="true" /> Ocupado
        </li>
        <li className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded bg-borda" aria-hidden="true" /> Bloqueado
        </li>
      </ul>

      {/* Dia escolhido */}
      {escolhido ? (
        <div className="mt-4 rounded-xl border border-borda bg-fundo/40 p-4" aria-live="polite">
          <p className="font-semibold first-letter:uppercase">{dataPorExtenso(escolhido)}</p>
          {situacao === "livre" ? (
            <p className="mt-2 flex items-center gap-2 text-livre">
              <span aria-hidden="true">✓</span> Livre o dia todo
            </p>
          ) : (
            <>
              <ul className="mt-2 space-y-2">
                {dia!.horarios.map((h, i) => (
                  <li key={i} className="flex items-center gap-3 text-sm">
                    <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-borda/70">
                      🔒
                    </span>
                    <span>
                      <span className="block font-medium">{h.confirmado ? "Evento fechado" : "Horário reservado"}</span>
                      <span className="block text-suave">{h.inicio ? textoHorario(h) : "horário não informado"}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <p className={`mt-3 text-sm ${situacao === "parcial" ? "text-livre" : "text-suave"}`}>
                {situacao === "parcial" ? "Fora desses horários, tá livre." : "Esse dia já tá fechado."}
              </p>
            </>
          )}
          {contato && situacao !== "ocupado" && (
            <a
              href={contato.modelo.replace("{dia}", escolhido)}
              className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-destaque px-4 py-3 font-semibold text-sobre-destaque hover:bg-destaque-forte"
            >
              {contato.rotulo}
            </a>
          )}
        </div>
      ) : (
        <p className="mt-4 text-center text-sm text-suave">Toque num dia para ver os horários.</p>
      )}
    </section>
  );
}
