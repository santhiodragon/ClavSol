"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Avatar } from "@/components/Avatar";
import type { ContatoPendente } from "@/lib/dados";
import { dataCurta } from "@/lib/datas";
import { avisoAberto } from "@/lib/sons";
import { responderDeuCerto, type RespostaDeuCerto } from "./actions";

// Um cartão por trabalho: "Fechou" / "Não rolou".
// Confirmado pelos dois → comemoração (som de recompensa + recado).

const RECADOS: Record<Exclude<RespostaDeuCerto, "erro">, string> = {
  confirmado: "🎉 Confirmado! +1 trabalho no perfil de vocês dois.",
  esperando: "Anotado! Assim que a outra pessoa confirmar, conta no perfil.",
  anotado: "Tudo bem, anotado. Obrigado por responder!",
};

function Cartao({ c }: { c: ContatoPendente }) {
  const [resposta, setResposta] = useState<RespostaDeuCerto | null>(null);
  const [enviando, iniciar] = useTransition();
  const primeiro = c.outro_nome.split(" ")[0];

  function responder(fechou: boolean) {
    iniciar(async () => {
      const r = await responderDeuCerto(c.id, fechou);
      setResposta(r);
      if (r === "confirmado") void avisoAberto("chamada");
    });
  }

  const pergunta =
    c.papel === "solicitante"
      ? `Você chamou ${primeiro}${c.instrumento ? ` (${c.instrumento.toLowerCase()})` : ""} pelo app. Fechou?`
      : `${primeiro} te chamou pelo app${c.instrumento ? ` pra ${c.instrumento.toLowerCase()}` : ""}. Rolou?`;

  return (
    <li className="rounded-2xl border border-borda bg-cartao p-4">
      <div className="flex items-center gap-3">
        <Link href={`/musico/${c.outro_id}`} className="shrink-0">
          <Avatar nome={c.outro_nome} fotoUrl={c.outro_foto} tamanho={48} />
        </Link>
        <div className="min-w-0">
          <p className="truncate font-semibold">{c.outro_nome}</p>
          <p className="text-sm text-suave">{dataCurta(c.data_trabalho)}</p>
        </div>
      </div>

      {resposta && resposta !== "erro" ? (
        <p
          role="status"
          className={`mt-3 rounded-xl px-3 py-2 text-sm ${resposta === "confirmado" ? "bg-livre/15 font-medium text-livre" : "bg-fundo/60"}`}
        >
          {RECADOS[resposta]}
        </p>
      ) : (
        <>
          <p className="mt-3 text-sm leading-snug">{pergunta}</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={enviando}
              onClick={() => responder(true)}
              className="rounded-xl bg-destaque px-4 py-3 font-semibold text-sobre-destaque hover:bg-destaque-forte disabled:opacity-60"
            >
              ✓ Fechou
            </button>
            <button
              type="button"
              disabled={enviando}
              onClick={() => responder(false)}
              className="rounded-xl border border-borda px-4 py-3 font-medium text-suave hover:border-suave hover:text-texto disabled:opacity-60"
            >
              Não rolou
            </button>
          </div>
          {resposta === "erro" && <p className="mt-2 text-center text-sm text-perigo">Não deu para salvar. Tente de novo.</p>}
        </>
      )}
    </li>
  );
}

export function ListaDeuCerto({ contatos }: { contatos: ContatoPendente[] }) {
  return (
    <ul className="mt-6 space-y-3">
      {contatos.map((c) => (
        <Cartao key={c.id} c={c} />
      ))}
    </ul>
  );
}
