"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { salvarBloqueio, type EstadoAcao } from "./actions";

const campo = "mt-2 w-full rounded-xl border border-borda bg-cartao px-4 py-3.5 text-base";

// Bloquear um dia ou um período ("não pego freela")
export function FormularioBloqueio({ dataInicial }: { dataInicial: string }) {
  const [estado, acao, salvando] = useActionState<EstadoAcao, FormData>(salvarBloqueio, { erro: null });
  const [inicio, setInicio] = useState(dataInicial);
  const [fim, setFim] = useState(dataInicial);

  return (
    <form action={acao} className="space-y-6">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="data_inicio" className="block text-sm font-medium">
            De
          </label>
          <input
            id="data_inicio"
            name="data_inicio"
            type="date"
            required
            value={inicio}
            onChange={(e) => {
              setInicio(e.target.value);
              if (fim < e.target.value) setFim(e.target.value);
            }}
            className={campo}
          />
        </div>
        <div>
          <label htmlFor="data_fim" className="block text-sm font-medium">
            Até
          </label>
          <input
            id="data_fim"
            name="data_fim"
            type="date"
            required
            min={inicio}
            value={fim}
            onChange={(e) => setFim(e.target.value)}
            className={campo}
          />
        </div>
      </div>

      <div>
        <label htmlFor="motivo" className="block text-sm font-medium">
          Motivo (opcional, só você vê)
        </label>
        <input id="motivo" name="motivo" maxLength={100} placeholder="Ex.: viagem, férias" className={campo} />
      </div>

      {estado.erro && (
        <p role="alert" className="rounded-xl border border-perigo/40 bg-perigo/10 p-3 text-sm text-perigo">
          {estado.erro}
        </p>
      )}

      <div className="flex gap-3">
        <Link
          href={`/agenda?mes=${dataInicial.slice(0, 7)}&dia=${dataInicial}`}
          className="rounded-2xl border border-borda px-5 py-4 text-base font-medium"
        >
          Voltar
        </Link>
        <button
          type="submit"
          disabled={salvando}
          className="flex-1 rounded-2xl bg-destaque px-5 py-4 text-base font-semibold text-sobre-destaque hover:bg-destaque-forte disabled:opacity-60"
        >
          {salvando ? "Salvando…" : "Bloquear"}
        </button>
      </div>
    </form>
  );
}
