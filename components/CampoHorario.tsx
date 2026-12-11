"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { tique } from "@/lib/sons";

// Campo de horário em RODA, igual ao despertador do celular.
//  • Rolar a coluna para cima/baixo: gira a roda (com impulso) e para no meio.
//    Dá a volta: depois do 23 vem o 00; depois do 59, o 00.
//  • Tocar no número do meio: abre o teclado para digitar (pula para os minutos).
//  • Tocar no número de cima/baixo: vai para ele.
//  • Teclado do PC: setas ↑↓ e Enter para digitar.
//  • Faz um "tique" de roleta a cada número que passa pelo meio.
// O horário é opcional: começa em "Definir horário" e pode ser limpo.
// Envia ao formulário um campo escondido "HH:MM" (ou vazio).

const ALTURA_ITEM = 44; // px de cada linha da roda
const COPIAS = 7; // a lista se repete para a roda "não ter fim"
const COPIA_DO_MEIO = Math.floor(COPIAS / 2);
const HORA_PADRAO = 20; // ao definir horário, começa às 20h

const doisDigitos = (n: number) => String(n).padStart(2, "0");

export function CampoHorario({
  id,
  name,
  valorInicial,
  rotulo,
}: {
  id: string;
  name: string;
  valorInicial?: string | null; // "21:15" ou "21:15:00"
  rotulo: string; // ex.: "Começa"
}) {
  const [h0, m0] = valorInicial ? valorInicial.split(":").map(Number) : [null, null];
  const [ativo, setAtivo] = useState(Boolean(valorInicial));
  const [horas, setHoras] = useState(h0 ?? HORA_PADRAO);
  const [minutos, setMinutos] = useState(m0 ?? 0);
  const [digitando, setDigitando] = useState<"h" | "m" | null>(null);
  const refDigitarHoras = useRef<HTMLInputElement>(null);
  const refDigitarMinutos = useRef<HTMLInputElement>(null);

  const valor = ativo ? `${doisDigitos(horas)}:${doisDigitos(minutos)}` : "";

  // Abre a digitação no mesmo toque (para o teclado do celular abrir)
  function abrirDigitacao(qual: "h" | "m") {
    flushSync(() => setDigitando(qual));
    const input = qual === "h" ? refDigitarHoras.current : refDigitarMinutos.current;
    input?.focus();
    input?.select();
  }

  if (!ativo) {
    return (
      <div>
        <input type="hidden" name={name} value="" />
        <button
          id={id}
          type="button"
          onClick={() => setAtivo(true)}
          style={{ height: ALTURA_ITEM * 3 }}
          className="flex w-full flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-borda bg-cartao text-sm text-suave hover:border-suave"
        >
          <span className="text-2xl font-semibold tabular-nums text-suave/60">-- : --</span>
          Definir horário
        </button>
      </div>
    );
  }

  return (
    <div>
      <input type="hidden" name={name} value={valor} />
      <div
        role="group"
        aria-label={rotulo}
        data-sem-arrasto // a roda não troca de aba ao ser arrastada
        className="relative flex items-stretch justify-center gap-1 rounded-xl border border-borda bg-cartao px-1"
      >
        {/* Faixa que marca a linha escolhida */}
        <div
          aria-hidden="true"
          style={{ top: ALTURA_ITEM, height: ALTURA_ITEM }}
          className="pointer-events-none absolute inset-x-1 rounded-lg bg-borda/60"
        />
        <Roda
          id={id}
          rotulo={`${rotulo}: horas`}
          max={23}
          valor={horas}
          onMudar={setHoras}
          digitando={digitando === "h"}
          refDigitar={refDigitarHoras}
          abrirDigitacao={() => abrirDigitacao("h")}
          aoCompletarDigitacao={() => abrirDigitacao("m")}
          fecharDigitacao={() => setDigitando((d) => (d === "h" ? null : d))}
        />
        <span aria-hidden="true" className="relative z-10 self-center pb-1 text-2xl font-bold">
          :
        </span>
        <Roda
          rotulo={`${rotulo}: minutos`}
          max={59}
          valor={minutos}
          onMudar={setMinutos}
          digitando={digitando === "m"}
          refDigitar={refDigitarMinutos}
          abrirDigitacao={() => abrirDigitacao("m")}
          fecharDigitacao={() => setDigitando((d) => (d === "m" ? null : d))}
        />
      </div>
      <button
        type="button"
        onClick={() => {
          setAtivo(false);
          setDigitando(null);
        }}
        className="mt-1 text-xs text-suave underline underline-offset-2"
      >
        Limpar
      </button>
    </div>
  );
}

function Roda({
  id,
  rotulo,
  max,
  valor,
  onMudar,
  digitando,
  refDigitar,
  abrirDigitacao,
  aoCompletarDigitacao,
  fecharDigitacao,
}: {
  id?: string;
  rotulo: string;
  max: number;
  valor: number;
  onMudar: (v: number) => void;
  digitando: boolean;
  refDigitar: React.RefObject<HTMLInputElement | null>;
  abrirDigitacao: () => void;
  aoCompletarDigitacao?: () => void;
  fecharDigitacao: () => void;
}) {
  const total = max + 1;
  const refRoda = useRef<HTMLDivElement>(null);
  const [centro, setCentro] = useState(COPIA_DO_MEIO * total + valor); // índice na lista repetida
  const timerParou = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Último número que fez "tique". Pulos feitos pelo código atualizam isto
  // antes de mexer na roda, para não tocar som sem a pessoa ter rolado.
  const indiceDoSom = useRef(COPIA_DO_MEIO * total + valor);
  const [textoDigitado, setTextoDigitado] = useState("");

  const valorDoIndice = (indice: number) => ((indice % total) + total) % total;

  // Posiciona a roda no valor inicial (sem animação), só na montagem
  useLayoutEffect(() => {
    const roda = refRoda.current;
    if (roda) {
      indiceDoSom.current = COPIA_DO_MEIO * total + valor;
      roda.scrollTop = indiceDoSom.current * ALTURA_ITEM;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Se o valor mudar por fora (digitação), gira a roda até ele
  useEffect(() => {
    const roda = refRoda.current;
    if (!roda) return;
    const atual = Math.round(roda.scrollTop / ALTURA_ITEM);
    if (((atual % total) + total) % total === valor) return;
    // Pulo direto (animação longa brigaria com o encaixe da roda)
    const alvo = COPIA_DO_MEIO * total + valor;
    indiceDoSom.current = alvo;
    roda.scrollTop = alvo * ALTURA_ITEM;
    setCentro(alvo);
  }, [valor, total]);

  useEffect(
    () => () => {
      if (timerParou.current) clearTimeout(timerParou.current);
    },
    [],
  );

  function aoRolar() {
    const roda = refRoda.current;
    if (!roda) return;
    const indice = Math.round(roda.scrollTop / ALTURA_ITEM);
    if (indice !== centro) setCentro(indice);
    if (indice !== indiceDoSom.current) {
      indiceDoSom.current = indice;
      tique(); // "roleta"
    }

    // Quando a roda para: encaixa no número mais perto, confirma o valor
    // e volta para a cópia do meio (para a roda nunca chegar ao fim)
    if (timerParou.current) clearTimeout(timerParou.current);
    timerParou.current = setTimeout(() => {
      const final = Math.round(roda.scrollTop / ALTURA_ITEM);
      if (Math.abs(roda.scrollTop - final * ALTURA_ITEM) > 1) {
        roda.scrollTo({ top: final * ALTURA_ITEM, behavior: "smooth" }); // encaixe suave
        return; // quando terminar o encaixe, este código roda de novo
      }
      const v = valorDoIndice(final);
      if (final < total || final >= (COPIAS - 1) * total) {
        const meio = COPIA_DO_MEIO * total + v;
        indiceDoSom.current = meio;
        roda.scrollTop = meio * ALTURA_ITEM;
        setCentro(meio);
      }
      if (v !== valor) onMudar(v);
    }, 100);
  }

  function irPara(indice: number) {
    refRoda.current?.scrollTo({ top: indice * ALTURA_ITEM, behavior: "smooth" });
  }

  function aoTeclar(e: React.KeyboardEvent<HTMLDivElement>) {
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      irPara(centro + (e.key === "ArrowDown" ? 1 : -1));
    } else if (e.key === "Enter" || /^\d$/.test(e.key)) {
      e.preventDefault();
      abrirDigitacao();
    }
  }

  // --- Digitação (toque no número do meio) ---
  function aoDigitar(e: React.ChangeEvent<HTMLInputElement>) {
    let texto = e.target.value.replace(/\D/g, "").slice(-2);
    if (texto.length === 2 && Number(texto) > max) texto = texto.slice(-1); // "27" → "7"
    setTextoDigitado(texto);
    if (texto.length === 2) {
      onMudar(Number(texto));
      if (aoCompletarDigitacao) aoCompletarDigitacao();
      else {
        // Terminou os minutos: fecha a digitação e devolve o foco para a roda
        const input = e.target;
        requestAnimationFrame(() => input.blur());
      }
    }
  }

  function aoSairDaDigitacao(e: React.FocusEvent<HTMLInputElement>) {
    const texto = e.currentTarget.value.replace(/\D/g, "");
    if (texto !== "") onMudar(Math.min(Number(texto), max));
    setTextoDigitado("");
    fecharDigitacao();
  }

  return (
    <div className="relative w-16">
      <div
        ref={refRoda}
        id={id}
        role="spinbutton"
        tabIndex={0}
        aria-label={rotulo}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={valor}
        aria-valuetext={doisDigitos(valor)}
        onScroll={aoRolar}
        onKeyDown={aoTeclar}
        data-sem-som // aqui o som é o "tique" da roleta, não o de toque
        style={{ height: ALTURA_ITEM * 3, overscrollBehavior: "contain" }}
        className="sem-barra relative overflow-y-scroll rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-destaque"
      >
        {/* Espaço em cima e embaixo para o primeiro/último item poder ficar no meio */}
        <div style={{ height: ALTURA_ITEM }} aria-hidden="true" />
        {Array.from({ length: COPIAS * total }, (_, indice) => {
          const distancia = Math.abs(indice - centro);
          return (
            <div
              key={indice}
              aria-hidden="true"
              onClick={() => (distancia === 0 ? abrirDigitacao() : irPara(indice))}
              style={{ height: ALTURA_ITEM }}
              className={`flex cursor-pointer select-none items-center justify-center tabular-nums ${
                distancia === 0
                  ? "text-[28px] font-bold text-texto"
                  : distancia === 1
                    ? "text-xl text-suave"
                    : "text-lg text-suave/40"
              }`}
            >
              {/* Só escreve o número perto do centro (o resto fica vazio, mais leve) */}
              {distancia <= 4 ? doisDigitos(valorDoIndice(indice)) : ""}
            </div>
          );
        })}
        <div style={{ height: ALTURA_ITEM }} aria-hidden="true" />
      </div>

      {digitando && (
        <input
          ref={refDigitar}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          aria-label={`Digite ${rotulo.toLowerCase()}`}
          value={textoDigitado}
          placeholder={doisDigitos(valor)}
          onChange={aoDigitar}
          onBlur={aoSairDaDigitacao}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              e.currentTarget.blur();
            }
          }}
          style={{ top: ALTURA_ITEM, height: ALTURA_ITEM }}
          className="absolute inset-x-0 z-20 rounded-lg border border-destaque bg-fundo text-center text-[28px] font-bold tabular-nums placeholder:text-suave/50"
        />
      )}
    </div>
  );
}
