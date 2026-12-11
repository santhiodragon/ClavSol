"use client";

import { useState } from "react";
import { type DiaAgenda, mensagemDoDia } from "@/lib/agendaPublica";
import { compartilharTexto, linkDaAgenda } from "@/lib/compartilhar";
import type { Bloqueio, Evento } from "@/lib/tipos";

// "Responder se tô livre": alguém perguntou "tá livre dia 20?". O app
// escreve a resposta com o que tem na agenda (como gente, não robô) e
// manda o link das outras datas de brinde no fim. Dá para editar antes.
export function ResponderDia({
  dia,
  eventos,
  bloqueios,
  codigo,
}: {
  dia: string;
  eventos: Evento[];
  bloqueios: Bloqueio[];
  codigo: string;
}) {
  const [recado, setRecado] = useState<string | null>(null);

  async function responder() {
    const situacao: DiaAgenda = {
      bloqueado: bloqueios.length > 0,
      horarios: eventos
        .filter((e) => e.status !== "cancelado")
        .map((e) => ({ inicio: e.hora_inicio, fim: e.hora_fim, confirmado: e.status === "confirmado" })),
    };
    const r = await compartilharTexto(mensagemDoDia(dia, situacao, linkDaAgenda(codigo)));
    if (r === "copiado") {
      setRecado("Resposta copiada! Cole no WhatsApp.");
      setTimeout(() => setRecado(null), 3000);
    }
  }

  return (
    <button
      type="button"
      onClick={responder}
      className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-destaque/15 px-4 py-3 text-sm font-semibold text-destaque hover:bg-destaque/25"
    >
      <span aria-hidden="true">💬</span>
      {recado ?? "Responder se tô livre nesse dia"}
    </button>
  );
}
