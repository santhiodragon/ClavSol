"use client";

import { useSyncExternalStore } from "react";
import { aoMudarSons, definirSons, sonsLigados } from "@/lib/sons";

// Liga/desliga os sons do app (vale só para este aparelho)
export function ChaveSons() {
  const ligado = useSyncExternalStore(aoMudarSons, sonsLigados, () => true);

  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl border border-borda bg-cartao p-4">
      <div>
        <p className="font-semibold">Sons do app</p>
        <p className="text-sm text-suave">Toques, roda de horário e show salvo.</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={ligado}
        aria-label="Sons do app"
        onClick={() => definirSons(!ligado)}
        className={`relative h-8 w-14 shrink-0 rounded-full transition-colors ${ligado ? "bg-destaque" : "bg-borda"}`}
      >
        <span
          className={`absolute top-1 h-6 w-6 rounded-full bg-texto transition-all ${ligado ? "left-7" : "left-1"}`}
        />
      </button>
    </div>
  );
}
