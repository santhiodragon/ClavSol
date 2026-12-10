"use client";

import { useActionState } from "react";
import { enviarChamada, type EstadoChamada } from "@/lib/acoesAvisos";

// "Chamada urgente": avisa de uma vez, no celular, todos os músicos livres
// da busca. Se o evento é em até 2 dias, vai como URGENTE (prioridade alta
// e o aviso fica na tela até a pessoa ver).
// Grátis por enquanto, com limite de 3 por dia. (Plano: R$ 9,90 cada.)

type Props = {
  filtros: {
    instrumento_id: number;
    data: string;
    cidade_id: number;
    raio_km: number;
    hora_inicio: string | null;
    hora_fim: string | null;
  };
  quantos: number;
  urgente: boolean;
};

const inicial: EstadoChamada = { mensagem: null, erro: false };

export function ChamadaUrgente({ filtros, quantos, urgente }: Props) {
  const [estado, acao, enviando] = useActionState(enviarChamada, inicial);
  const enviado = Boolean(estado.mensagem) && !estado.erro;

  return (
    <form
      action={acao}
      className={`rounded-2xl border p-4 ${urgente ? "border-perigo/50 bg-perigo/10" : "border-destaque/40 bg-destaque/10"}`}
    >
      {Object.entries(filtros).map(([nome, valor]) => (
        <input key={nome} type="hidden" name={nome} value={valor ?? ""} />
      ))}

      <p className="font-semibold">
        {urgente ? "🚨 Chamada urgente" : "📣 Chamar todos de uma vez"}
      </p>
      <p className="mt-1 text-sm leading-snug text-suave">
        {urgente
          ? `Show em cima da hora? Avise agora no celular ${quantos === 1 ? "o músico livre" : `os ${quantos} livres`}, com prioridade alta.`
          : `Mande um aviso no celular ${quantos === 1 ? "do músico livre" : `dos ${quantos} livres`} de uma vez só.`}{" "}
        Quem tiver interesse te chama.
      </p>

      {!enviado && (
        <button
          type="submit"
          disabled={enviando}
          className={`mt-3 w-full rounded-xl px-4 py-3 font-semibold disabled:opacity-60 ${
            urgente ? "bg-perigo text-white hover:brightness-110" : "bg-destaque text-sobre-destaque hover:bg-destaque-forte"
          }`}
        >
          {enviando ? "Avisando…" : urgente ? "Avisar todos agora" : "Avisar todos"}
        </button>
      )}

      {estado.mensagem && (
        <p
          role="status"
          className={`mt-3 rounded-xl px-3 py-2 text-sm ${estado.erro ? "bg-fundo/60 text-texto" : "bg-livre/15 font-medium text-livre"}`}
        >
          {estado.mensagem}
        </p>
      )}
      <p className="mt-2 text-center text-xs text-suave">Grátis por enquanto · até 3 chamadas por dia</p>
    </form>
  );
}
