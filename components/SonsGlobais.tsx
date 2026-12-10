"use client";

import { useEffect } from "react";
import { liberarSom, toque } from "@/lib/sons";

// Som de toque em qualquer botão, link ou opção do app (um lugar só, em vez
// de espalhar em cada botão). Para silenciar um elemento: data-sem-som.
const CLICAVEIS = 'a, button, [role="button"], label, summary, select';

export function SonsGlobais() {
  useEffect(() => {
    function aoApertar(e: PointerEvent) {
      liberarSom();
      const alvo = (e.target as Element | null)?.closest(CLICAVEIS);
      if (!alvo || alvo.closest("[data-sem-som]")) return;
      if ((alvo as HTMLButtonElement).disabled) return;
      toque();
    }
    // No celular, o som só é liberado ao soltar o dedo / no clique
    const liberar = () => liberarSom();
    document.addEventListener("pointerdown", aoApertar, true);
    document.addEventListener("touchend", liberar, true);
    document.addEventListener("click", liberar, true);
    document.addEventListener("keydown", liberar, true);
    return () => {
      document.removeEventListener("pointerdown", aoApertar, true);
      document.removeEventListener("touchend", liberar, true);
      document.removeEventListener("click", liberar, true);
      document.removeEventListener("keydown", liberar, true);
    };
  }, []);
  return null;
}
