"use client";

import { useState } from "react";
import { mensagemAgenda } from "@/lib/agendaPublica";
import { compartilharTexto, linkDaAgenda } from "@/lib/compartilhar";

// "Compartilhar minha agenda": manda o link com uma frase de gente
// (nunca o link sozinho). Diferente do convite: aqui quem recebe vê os
// dias livres e pede a data direto no WhatsApp.
export function CompartilharAgenda({ codigo, destaque = false }: { codigo: string; destaque?: boolean }) {
  const [recado, setRecado] = useState<string | null>(null);

  async function compartilhar() {
    const r = await compartilharTexto(mensagemAgenda(linkDaAgenda(codigo)));
    if (r === "copiado") {
      setRecado("Link copiado! Cole no WhatsApp.");
      setTimeout(() => setRecado(null), 3000);
    }
  }

  return (
    <button
      type="button"
      onClick={compartilhar}
      className={
        destaque
          ? "flex w-full items-center justify-center gap-2 rounded-2xl bg-destaque px-5 py-4 text-base font-semibold text-sobre-destaque hover:bg-destaque-forte"
          : "flex w-full items-center justify-center gap-2 rounded-2xl border border-destaque/50 px-4 py-3 text-sm font-semibold text-destaque hover:bg-destaque/10"
      }
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="h-5 w-5">
        <rect x="3" y="4" width="18" height="17" rx="3" />
        <path d="M3 9h18M8 2v4M16 2v4" />
        <path d="m10 15 2 2 4-4" />
      </svg>
      {recado ?? "Compartilhar minha agenda"}
    </button>
  );
}
