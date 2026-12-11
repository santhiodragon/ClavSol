"use client";

import { useEffect, useState, useTransition } from "react";
import { preCarregarAmostras } from "@/lib/amostras";
import { IconeInstrumento } from "@/components/IconeInstrumento";
import { lembrarInstrumento, previaInstrumento } from "@/lib/sons";
import { salvarSomInstrumento } from "./actions";

type Props = {
  instrumentos: { id: number; nome: string }[];
  atual: { id: number | null; nome: string }; // id null = ainda não escolheu (usa o padrão)
};

// Escolha do instrumento que toca quando você confirma um show.
// Só você vê (fica numa tabela que só o dono da conta lê).
// Tocar num instrumento já toca a prévia e salva na hora.
export function EscolhaSom({ instrumentos, atual }: Props) {
  const [aberto, setAberto] = useState(false);
  const [escolhido, setEscolhido] = useState(atual.nome);
  const [salvo, setSalvo] = useState(false);
  const [salvando, iniciar] = useTransition();

  // Sons gravados (cavaco, violão, viola): deixa o atual já baixado
  useEffect(() => {
    preCarregarAmostras(atual.nome);
    lembrarInstrumento(atual.nome);
  }, [atual.nome]);

  function escolher(i: { id: number; nome: string }) {
    previaInstrumento(i.nome);
    lembrarInstrumento(i.nome);
    setEscolhido(i.nome);
    setSalvo(false);
    iniciar(async () => {
      await salvarSomInstrumento(i.id);
      setSalvo(true);
    });
  }

  return (
    <div className="rounded-2xl border border-borda bg-cartao p-4">
      <div className="flex items-center gap-3">
        <IconeInstrumento nome={escolhido} className="h-11 w-11 shrink-0 text-destaque" />
        <div className="min-w-0 flex-1">
          <p className="font-semibold">Som do show confirmado</p>
          <p className="text-sm text-suave">
            {escolhido} · <span className="text-xs">só você vê</span>
          </p>
        </div>
        <button
          type="button"
          onClick={() => setAberto((a) => !a)}
          aria-expanded={aberto}
          className="shrink-0 rounded-xl border border-borda px-3 py-2 text-sm hover:border-suave"
        >
          {aberto ? "Fechar" : "Trocar"}
        </button>
      </div>

      {aberto && (
        <>
          <p className="mt-4 text-sm leading-relaxed text-suave">
            Toque para ouvir. É esse instrumento que comemora quando você confirma um show.
          </p>
          <div role="radiogroup" aria-label="Instrumento do som" className="mt-3 grid grid-cols-3 gap-2.5">
            {instrumentos.map((i) => {
              const ativo = i.nome === escolhido;
              return (
                <button
                  key={i.id}
                  type="button"
                  role="radio"
                  aria-checked={ativo}
                  onClick={() => escolher(i)}
                  className={`flex flex-col items-center justify-center gap-1.5 rounded-2xl border px-1 pb-2.5 pt-3 text-center text-sm transition ${
                    ativo
                      ? "border-destaque bg-destaque/10 font-semibold text-destaque"
                      : "border-borda bg-fundo/40 hover:border-suave"
                  }`}
                >
                  <IconeInstrumento nome={i.nome} className="h-10 w-10" />
                  {i.nome}
                </button>
              );
            })}
          </div>
          <p className="mt-3 h-5 text-center text-xs text-suave" aria-live="polite">
            {salvando ? "Salvando…" : salvo ? "Salvo ✓" : ""}
          </p>
        </>
      )}
    </div>
  );
}
