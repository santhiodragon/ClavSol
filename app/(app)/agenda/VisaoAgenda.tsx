"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AtivarAvisos } from "@/components/AtivarAvisos";
import { CompartilharAgenda } from "@/components/CompartilharAgenda";
import { InstalarApp } from "@/components/InstalarApp";
import { preCarregarAmostras } from "@/lib/amostras";
import { lembrarInstrumento, showConfirmado, showPendente } from "@/lib/sons";
import { BotaoConfirmar } from "@/components/BotaoConfirmar";
import { dataCurta, dataPorExtenso, nomeDoMes } from "@/lib/datas";
import type { Bloqueio, Evento, ResumoFinanceiro } from "@/lib/tipos";
import { excluirBloqueio } from "./actions";
import { CacheDoMes } from "./CacheDoMes";
import { Calendario } from "./Calendario";
import { CartaoEvento } from "./CartaoEvento";
import { ResponderDia } from "./ResponderDia";
import { SeloAgenda } from "./SeloAgenda";

export type DadosAgenda = {
  primeiroNome: string;
  instrumentoSom: string; // instrumento escolhido no Perfil para o som de confirmado
  atualizadaEm: string | null;
  mes: string;
  hoje: string;
  diaSelecionado: string | null;
  eventosDoMes: Evento[];
  bloqueiosDoMes: Bloqueio[];
  proximos: Evento[];
  nomesCidades: Record<number, string>;
  resumo: ResumoFinanceiro; // contador do cachê
  deuCertoPendentes: number; // trabalhos esperando o "Deu certo?"
  codigoAgenda: string | null; // link "Tá livre?" para compartilhar (/m/<código>)
};

// Tela da agenda (só exibe; quem busca os dados é a page.tsx).
// Trocar de dia é instantâneo: os shows do mês inteiro já vieram do servidor,
// então só filtramos aqui e atualizamos o endereço (sem ir ao servidor).
export function VisaoAgenda(props: DadosAgenda) {
  const [diaSelecionado, setDiaSelecionado] = useState(props.diaSelecionado);
  const d = { ...props, diaSelecionado };

  // Já deixa baixados os sons gravados do instrumento (cavaco, violão, viola)
  // e lembra o instrumento neste aparelho (os avisos no celular usam ele)
  useEffect(() => {
    preCarregarAmostras(props.instrumentoSom);
    lembrarInstrumento(props.instrumentoSom);
  }, [props.instrumentoSom]);

  // Acabou de salvar um show: toca o som do status e limpa o aviso do endereço
  //  confirmado → "conquista" (sobe a cada show confirmado seguido)
  //  pendente   → duas notas "no ar", sem resolver (pede a confirmação)
  useEffect(() => {
    const url = new URL(window.location.href);
    const salvo = url.searchParams.get("salvo");
    if (!salvo) return;
    if (salvo === "confirmado") showConfirmado(props.instrumentoSom);
    else if (salvo === "pendente") showPendente(props.instrumentoSom);
    url.searchParams.delete("salvo");
    window.history.replaceState(null, "", url.pathname + url.search);
  }, [props.instrumentoSom]); // roda ao abrir (depois o aviso some da URL)

  function escolherDia(dia: string) {
    setDiaSelecionado(dia);
    // Mantém o endereço certo (voltar/compartilhar/recarregar abrem o mesmo dia)
    window.history.replaceState(null, "", `/agenda?mes=${props.mes}&dia=${dia}`);
  }

  const eventosDoDia = diaSelecionado
    ? d.eventosDoMes.filter((e) => e.data === diaSelecionado)
    : [];
  const bloqueiosDoDia = diaSelecionado
    ? d.bloqueiosDoMes.filter((b) => b.data_inicio <= diaSelecionado && b.data_fim >= diaSelecionado)
    : [];
  const cidade = (id: number | null) => (id ? d.nomesCidades[id] : null);

  return (
    <>
      {/* Convite para instalar o app (some se já estiver instalado) e,
          depois, para ligar os avisos no celular */}
      <div className="mb-6 space-y-3 empty:hidden">
        {/* "Deu certo?": trabalho de ontem para confirmar (vem primeiro) */}
        {d.deuCertoPendentes > 0 && (
          <Link
            href="/confirmar"
            className="flex items-center gap-3 rounded-2xl border border-destaque/50 bg-destaque/10 p-4 hover:bg-destaque/15"
          >
            <span aria-hidden="true" className="text-3xl">
              🤝
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">Deu certo?</span>
              <span className="block text-sm leading-snug text-suave">
                {d.deuCertoPendentes === 1
                  ? "Você tem 1 trabalho pelo app pra confirmar."
                  : `Você tem ${d.deuCertoPendentes} trabalhos pelo app pra confirmar.`}{" "}
                Conta no seu perfil.
              </span>
            </span>
            <span aria-hidden="true" className="text-xl text-destaque">
              ›
            </span>
          </Link>
        )}
        <InstalarApp variante="destaque" />
        <AtivarAvisos variante="destaque" />
      </div>

      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-sm text-suave">Olá, {d.primeiroNome}</p>
          <h1 className="mt-1 text-3xl font-bold">Sua agenda</h1>
        </div>
        <Link
          href={`/agenda/novo?data=${d.diaSelecionado ?? d.hoje}`}
          className="rounded-2xl bg-destaque px-4 py-3 text-sm font-semibold text-sobre-destaque hover:bg-destaque-forte"
        >
          + Show
        </Link>
      </div>

      {/* Link "Tá livre?": quem recebe vê os dias livres e pede a data */}
      {d.codigoAgenda && (
        <div className="mt-5">
          <CompartilharAgenda codigo={d.codigoAgenda} />
        </div>
      )}

      <div className="mt-4">
        <SeloAgenda atualizadaEm={d.atualizadaEm} />
      </div>

      <div className="mt-4">
        <Calendario
          mes={d.mes}
          hoje={d.hoje}
          diaSelecionado={d.diaSelecionado}
          eventos={d.eventosDoMes}
          bloqueios={d.bloqueiosDoMes}
          aoEscolherDia={escolherDia}
        />
      </div>

      {/* Quanto você vai ganhar no mês (soma automática dos cachês) */}
      <div className="mt-3 empty:hidden">
        <CacheDoMes eventos={d.eventosDoMes} nomeMes={nomeDoMes(d.mes)} mes={d.mes} hoje={d.hoje} resumo={d.resumo} />
      </div>

      {/* Detalhes do dia escolhido */}
      {d.diaSelecionado ? (
        <section className="mt-6" aria-live="polite">
          <h2 className="text-lg font-semibold first-letter:uppercase">
            {dataPorExtenso(d.diaSelecionado)}
          </h2>

          <div className="mt-3 space-y-3">
            {eventosDoDia.map((evento) => (
              <CartaoEvento key={evento.id} evento={evento} nomeCidade={cidade(evento.cidade_id)} />
            ))}

            {bloqueiosDoDia.map((b) => (
              <div
                key={b.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-borda bg-borda/40 p-4"
              >
                <div className="text-sm">
                  <p className="font-semibold">Bloqueado{b.motivo ? ` · ${b.motivo}` : ""}</p>
                  <p className="text-suave">
                    {b.data_inicio === b.data_fim
                      ? "Só este dia"
                      : `${dataCurta(b.data_inicio)} até ${dataCurta(b.data_fim)}`}
                  </p>
                </div>
                <form action={excluirBloqueio}>
                  <input type="hidden" name="id" value={b.id} />
                  <input type="hidden" name="dia" value={d.diaSelecionado!} />
                  <BotaoConfirmar
                    pergunta="Desbloquear? Você volta a aparecer nas buscas nesses dias."
                    className="rounded-xl border border-borda px-3 py-2 text-sm hover:border-suave"
                  >
                    Desbloquear
                  </BotaoConfirmar>
                </form>
              </div>
            ))}

            {eventosDoDia.length === 0 && bloqueiosDoDia.length === 0 && (
              <p className="rounded-2xl border border-dashed border-borda p-4 text-sm text-suave">
                Dia livre: você aparece nas buscas para esta data.
              </p>
            )}
          </div>

          <div className="mt-3 flex gap-3">
            <Link
              href={`/agenda/novo?data=${d.diaSelecionado}`}
              className="flex-1 rounded-2xl border border-borda px-4 py-3 text-center text-sm font-medium hover:border-suave"
            >
              + Show neste dia
            </Link>
            {bloqueiosDoDia.length === 0 && (
              <Link
                href={`/agenda/bloquear?data=${d.diaSelecionado}`}
                className="flex-1 rounded-2xl border border-borda px-4 py-3 text-center text-sm font-medium hover:border-suave"
              >
                Bloquear dia
              </Link>
            )}
          </div>

          {/* Alguém perguntou "tá livre dia X?": resposta pronta + link */}
          {d.codigoAgenda && d.diaSelecionado! >= d.hoje && (
            <ResponderDia
              dia={d.diaSelecionado!}
              eventos={eventosDoDia}
              bloqueios={bloqueiosDoDia}
              codigo={d.codigoAgenda}
            />
          )}
        </section>
      ) : (
        <p className="mt-6 text-sm text-suave">Toque num dia para ver os detalhes.</p>
      )}

      {/* Próximos shows */}
      <section className="mt-10">
        <h2 className="text-lg font-semibold">Próximos shows</h2>
        {d.proximos.length > 0 ? (
          <div className="mt-3 space-y-3">
            {d.proximos.map((evento) => (
              <CartaoEvento
                key={evento.id}
                evento={evento}
                nomeCidade={cidade(evento.cidade_id)}
                mostrarData
              />
            ))}
          </div>
        ) : (
          <p className="mt-3 rounded-2xl border border-dashed border-borda p-4 text-sm text-suave">
            Nenhum show marcado. Toque em <strong>+ Show</strong> para adicionar o primeiro.
          </p>
        )}
      </section>
    </>
  );
}
