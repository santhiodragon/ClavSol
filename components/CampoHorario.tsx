"use client";

import { useRef, useState } from "react";

// Campo de horário digital "HH : MM".
//  • Tocar: abre o teclado numérico para digitar (pula sozinho para os minutos).
//  • Arrastar para cima/baixo: gira os números como uma roleta (dá a volta).
//  • Setinhas ▲▼ e teclas ↑↓: sobe/desce de 1 em 1.
// Envia ao formulário um campo escondido "HH:MM" (ou vazio, se não preenchido).

const PIXELS_POR_PASSO = 16; // quanto arrastar para mudar 1 número

const doisDigitos = (n: number) => String(n).padStart(2, "0");
const girar = (n: number, max: number) => ((n % (max + 1)) + (max + 1)) % (max + 1);

export function CampoHorario({
  id,
  name,
  valorInicial,
  rotulo,
}: {
  id: string;
  name: string;
  valorInicial?: string | null; // "21:15" ou "21:15:00"
  rotulo: string; // ex.: "Começa" — usado pelos leitores de tela
}) {
  const [h0, m0] = valorInicial ? valorInicial.split(":") : ["", ""];
  const [horas, setHoras] = useState(h0 ?? "");
  const [minutos, setMinutos] = useState(m0 ?? "");
  const refMinutos = useRef<HTMLInputElement>(null);

  // Valor final enviado: só existe se a hora foi preenchida
  const valor =
    horas === ""
      ? ""
      : `${doisDigitos(Math.min(Number(horas), 23))}:${doisDigitos(Math.min(Number(minutos || 0), 59))}`;

  function limpar() {
    setHoras("");
    setMinutos("");
  }

  return (
    <div>
      <input type="hidden" name={name} value={valor} />
      <div className="flex items-center gap-1.5" role="group" aria-label={rotulo}>
        <Roleta
          id={id}
          rotulo={`${rotulo}: horas`}
          valor={horas}
          max={23}
          vazioInicial={20}
          onMudar={(v) => {
            setHoras(v);
            // Ao girar a hora pela primeira vez, completa os minutos com 00
            if (v !== "" && minutos === "") setMinutos("00");
          }}
          aoCompletar={() => {
            // Pula para os minutos já em modo digitação (o teclado continua aberto)
            const minutosInput = refMinutos.current;
            if (!minutosInput) return;
            minutosInput.readOnly = false;
            minutosInput.focus();
            minutosInput.select();
          }}
        />
        <span aria-hidden="true" className="pb-0.5 text-2xl font-semibold text-suave">
          :
        </span>
        <Roleta
          refInput={refMinutos}
          rotulo={`${rotulo}: minutos`}
          valor={minutos}
          max={59}
          vazioInicial={0}
          onMudar={(v) => {
            setMinutos(v);
            if (v !== "" && horas === "") setHoras("20");
          }}
        />
      </div>
      <button
        type="button"
        onClick={limpar}
        className={`mt-1 text-xs text-suave underline underline-offset-2 ${valor ? "" : "invisible"}`}
        tabIndex={valor ? 0 : -1}
      >
        Limpar
      </button>
    </div>
  );
}

function Roleta({
  id,
  refInput,
  rotulo,
  valor,
  max,
  vazioInicial,
  onMudar,
  aoCompletar,
}: {
  id?: string;
  refInput?: React.RefObject<HTMLInputElement | null>;
  rotulo: string;
  valor: string;
  max: number;
  vazioInicial: number; // de onde começa a girar se estiver vazio
  onMudar: (v: string) => void;
  aoCompletar?: () => void;
}) {
  const refLocal = useRef<HTMLInputElement>(null);
  const ref = refInput ?? refLocal;
  const [editando, setEditando] = useState(false);
  const arraste = useRef<{ y: number; inicial: number; moveu: boolean } | null>(null);
  const fimDoArraste = useRef(0);

  const numero = valor === "" ? null : Math.min(Number(valor), max);
  const passo = (delta: number) => onMudar(doisDigitos(girar((numero ?? vazioInicial) + delta, max)));

  // --- Arrastar (toque ou mouse) ---
  function aoPressionar(e: React.PointerEvent<HTMLInputElement>) {
    if (editando) return; // digitando: deixa o cursor funcionar normalmente
    // No mouse, evita que o clique já dê foco/seleção e atrapalhe o arraste
    if (e.pointerType === "mouse") e.preventDefault();
    arraste.current = { y: e.clientY, inicial: numero ?? vazioInicial, moveu: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function aoMover(e: React.PointerEvent<HTMLInputElement>) {
    const a = arraste.current;
    if (!a) return;
    const dy = a.y - e.clientY; // para cima = aumenta
    if (!a.moveu && Math.abs(dy) < 6) return;
    a.moveu = true;
    const passos = Math.trunc(dy / PIXELS_POR_PASSO);
    onMudar(doisDigitos(girar(a.inicial + passos, max)));
  }

  function aoSoltar(e: React.PointerEvent<HTMLInputElement>) {
    const a = arraste.current;
    arraste.current = null;
    if (!a) return;
    if (a.moveu) {
      fimDoArraste.current = Date.now();
      return;
    }
    // Foi só um toque: libera a digitação e abre o teclado (no mesmo gesto)
    const input = e.currentTarget;
    input.readOnly = false;
    input.focus();
    input.select();
    setEditando(true);
  }

  // Foco por teclado (Tab) ou vindo do campo das horas: entra em modo digitação.
  // Logo depois de um arraste, ignora (o toque que encerrou o arraste não é para digitar).
  function aoFocar(e: React.FocusEvent<HTMLInputElement>) {
    if (editando || Date.now() - fimDoArraste.current < 400) return;
    e.currentTarget.readOnly = false;
    e.currentTarget.select();
    setEditando(true);
  }

  // --- Digitar ---
  function aoDigitar(e: React.ChangeEvent<HTMLInputElement>) {
    let texto = e.target.value.replace(/\D/g, "").slice(-2);
    // Dois dígitos inválidos (ex.: "27" na hora): fica só o último
    if (texto.length === 2 && Number(texto) > max) texto = texto.slice(-1);
    onMudar(texto);
    if (texto.length === 2) aoCompletar?.();
  }

  function aoSair(e: React.FocusEvent<HTMLInputElement>) {
    setEditando(false);
    // Lê o que está no campo agora (o estado pode ainda não ter atualizado)
    const atual = e.currentTarget.value.replace(/\D/g, "");
    if (atual !== "") onMudar(doisDigitos(Math.min(Number(atual), max)));
  }

  function aoTeclar(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowUp") {
      e.preventDefault();
      passo(1);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      passo(-1);
    } else if (e.key === "Enter" && editando) {
      e.preventDefault();
      e.currentTarget.blur();
    } else if (!editando && /^\d$/.test(e.key)) {
      // Teclado físico: começa a digitar direto
      e.currentTarget.readOnly = false;
      setEditando(true);
    }
  }

  const botaoSeta =
    "flex h-7 w-14 items-center justify-center rounded-lg text-xs text-suave hover:bg-borda active:bg-borda";

  return (
    <div className="flex flex-col items-center">
      <button type="button" tabIndex={-1} aria-hidden="true" onClick={() => passo(1)} className={botaoSeta}>
        ▲
      </button>
      <input
        ref={ref}
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        role="spinbutton"
        aria-label={rotulo}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={numero ?? undefined}
        aria-valuetext={numero === null ? "vazio" : String(numero)}
        readOnly={!editando}
        placeholder="--"
        value={editando ? valor : numero === null ? "" : doisDigitos(numero)}
        onChange={aoDigitar}
        onFocus={aoFocar}
        onBlur={aoSair}
        onKeyDown={aoTeclar}
        onPointerDown={aoPressionar}
        onPointerMove={aoMover}
        onPointerUp={aoSoltar}
        onPointerCancel={() => (arraste.current = null)}
        style={{ touchAction: "none" }}
        className={`h-14 w-14 cursor-ns-resize select-none rounded-xl border bg-cartao text-center text-2xl font-semibold tabular-nums placeholder:text-suave/60 ${
          editando ? "border-destaque" : "border-borda"
        }`}
      />
      <button type="button" tabIndex={-1} aria-hidden="true" onClick={() => passo(-1)} className={botaoSeta}>
        ▼
      </button>
    </div>
  );
}
