"use client";

import { useState } from "react";

// Colunas dos últimos 30 dias (uma série, uma cor). Tocar numa coluna
// mostra o dia e o número; sem tocar, mostra o total do período.
export function GraficoDias({ titulo, dias }: { titulo: string; dias: { dia: string; n: number }[] }) {
  const [escolhido, setEscolhido] = useState<number | null>(null);
  const maximo = Math.max(1, ...dias.map((d) => d.n));
  const total = dias.reduce((s, d) => s + d.n, 0);
  const sel = escolhido === null ? null : dias[escolhido];
  const rotuloDia = (iso: string) => `${iso.slice(8)}/${iso.slice(5, 7)}`;

  return (
    <figure className="rounded-2xl border border-borda bg-cartao p-4">
      <figcaption className="flex items-baseline justify-between gap-2">
        <span className="text-sm text-suave">{titulo}</span>
        <span className="tabular-nums text-sm" aria-live="polite">
          {sel ? (
            <>
              <span className="text-suave">{rotuloDia(sel.dia)} · </span>
              <strong>{sel.n}</strong>
            </>
          ) : (
            <>
              <strong>{total}</strong> <span className="text-suave">em 30 dias</span>
            </>
          )}
        </span>
      </figcaption>
      <div className="mt-3 flex h-20 items-end gap-[2px] border-b border-borda" role="list" aria-label={titulo}>
        {dias.map((d, i) => (
          <button
            key={d.dia}
            type="button"
            role="listitem"
            data-sem-som
            aria-label={`${rotuloDia(d.dia)}: ${d.n}`}
            onClick={() => setEscolhido(escolhido === i ? null : i)}
            className="group flex h-full flex-1 items-end"
          >
            <span
              className={`w-full rounded-t-[4px] ${escolhido === i ? "bg-destaque-forte" : "bg-destaque/80 group-hover:bg-destaque"}`}
              style={{ height: d.n ? `${Math.max(6, (d.n / maximo) * 100)}%` : "2px", opacity: d.n ? 1 : 0.25 }}
            />
          </button>
        ))}
      </div>
      <div className="mt-1 flex justify-between text-[11px] text-suave tabular-nums">
        <span>{rotuloDia(dias[0]?.dia ?? "")}</span>
        <span>hoje</span>
      </div>
    </figure>
  );
}
