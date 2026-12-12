"use client";

import { useActionState, useState } from "react";
import { type EstadoApelido, salvarApelido } from "./actions";

// Escolher o nome do link da agenda: …/m/santhiago (fica bonito na bio)
export function ApelidoLink({ atual, sugestao }: { atual: string | null; sugestao: string | null }) {
  const [estado, acao, salvando] = useActionState<EstadoApelido, FormData>(salvarApelido, { erro: null, ok: false });
  const [editando, setEditando] = useState(false);
  const [valor, setValor] = useState(atual ?? sugestao ?? "");
  const base = typeof window === "undefined" ? "" : `${window.location.host}/m/`;

  if (!editando) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-xl border border-borda px-4 py-3">
        <span className="min-w-0">
          <span className="block text-sm font-medium">Nome do seu link</span>
          <span className="block truncate text-sm text-suave">
            {atual ? `…/m/${atual}` : "Ainda é um código. Coloque seu nome!"}
          </span>
        </span>
        <button
          type="button"
          onClick={() => setEditando(true)}
          className="shrink-0 rounded-lg border border-borda px-3 py-1.5 text-sm text-destaque hover:border-suave"
        >
          {atual ? "Trocar" : "Escolher"}
        </button>
      </div>
    );
  }

  return (
    <form
      action={acao}
      className="rounded-xl border border-destaque/50 p-4"
    >
      <label htmlFor="apelido" className="text-sm font-medium">
        Nome do seu link
      </label>
      <div className="mt-2 flex items-center rounded-xl border border-borda bg-fundo px-3 focus-within:border-destaque">
        <span className="shrink-0 text-sm text-suave">{base || "…/m/"}</span>
        <input
          id="apelido"
          name="apelido"
          value={valor}
          onChange={(e) => setValor(e.target.value.toLowerCase().replace(/[^a-z0-9._]/g, ""))}
          maxLength={30}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          placeholder="seunome"
          className="min-w-0 flex-1 bg-transparent py-3 text-base outline-none"
        />
      </div>
      <p className="mt-1.5 text-xs text-suave">Dica: use o mesmo do seu Instagram. O link antigo (com código) continua funcionando.</p>
      {estado.erro && <p className="mt-2 text-sm text-perigo">{estado.erro}</p>}
      {estado.ok && !salvando && <p className="mt-2 text-sm text-livre">Salvo! ✓</p>}
      <div className="mt-3 flex gap-2">
        <button
          type="submit"
          disabled={salvando}
          className="flex-1 rounded-xl bg-destaque px-4 py-2.5 font-semibold text-sobre-destaque hover:bg-destaque-forte disabled:opacity-60"
        >
          {salvando ? "Salvando…" : "Salvar"}
        </button>
        <button type="button" onClick={() => setEditando(false)} className="rounded-xl px-4 py-2.5 text-sm text-suave">
          Fechar
        </button>
      </div>
    </form>
  );
}
