"use client";

import { useActionState, useState } from "react";
import { excluirConta, type EstadoExclusao } from "./actions";

// Área de exclusão da conta, com confirmação para evitar acidente
export function ExcluirConta() {
  const [aberto, setAberto] = useState(false);
  const [estado, acao, excluindo] = useActionState<EstadoExclusao, FormData>(excluirConta, {
    erro: null,
  });

  if (!aberto) {
    return (
      <button
        type="button"
        onClick={() => setAberto(true)}
        className="text-sm text-suave underline underline-offset-2 hover:text-perigo"
      >
        Excluir minha conta
      </button>
    );
  }

  return (
    <form action={acao} className="rounded-2xl border border-perigo/40 bg-perigo/10 p-5">
      <p className="font-semibold text-perigo">Excluir conta</p>
      <p className="mt-2 text-sm leading-relaxed">
        Isso apaga seu perfil, sua agenda e tudo o que você cadastrou. Não dá para desfazer.
      </p>
      <label htmlFor="confirmacao" className="mt-4 block text-sm">
        Digite <strong>EXCLUIR</strong> para confirmar:
      </label>
      <input
        id="confirmacao"
        name="confirmacao"
        autoComplete="off"
        className="mt-2 w-full rounded-xl border border-borda bg-fundo px-4 py-3 text-base"
      />
      {estado.erro && (
        <p role="alert" className="mt-3 text-sm text-perigo">
          {estado.erro}
        </p>
      )}
      <div className="mt-4 flex gap-3">
        <button
          type="button"
          onClick={() => setAberto(false)}
          className="flex-1 rounded-xl border border-borda px-4 py-3 text-sm"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={excluindo}
          className="flex-1 rounded-xl bg-perigo px-4 py-3 text-sm font-semibold text-fundo disabled:opacity-60"
        >
          {excluindo ? "Excluindo…" : "Excluir de vez"}
        </button>
      </div>
    </form>
  );
}
