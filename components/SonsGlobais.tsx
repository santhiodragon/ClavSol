"use client";

import { useEffect } from "react";
import { avisoAberto, avisoChegou, liberarSom, toque } from "@/lib/sons";
import type { CategoriaAviso } from "@/lib/sonsAviso";

const CATEGORIAS: CategoriaAviso[] = ["vespera", "agenda", "chamada", "urgente", "teste"];
const ehCategoria = (v: unknown): v is CategoriaAviso => CATEGORIAS.includes(v as CategoriaAviso);

// Som de toque em qualquer botão, link ou opção do app (um lugar só, em vez
// de espalhar em cada botão). Para silenciar um elemento: data-sem-som.
const CLICAVEIS = 'a, button, [role="button"], label, summary, select';

export function SonsGlobais() {
  // Sons dos avisos no celular
  useEffect(() => {
    // 1) A pessoa tocou no aviso e o app abriu (?aviso=...): recompensa
    const url = new URL(window.location.href);
    const aberto = url.searchParams.get("aviso");
    if (ehCategoria(aberto)) {
      void avisoAberto(aberto);
      url.searchParams.delete("aviso");
      window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
    }
    // 2) Chegou um aviso com o app aberto na tela: "plim"
    function aoReceber(e: MessageEvent) {
      const dados = e.data as { tipo?: string; categoria?: unknown } | null;
      if (dados?.tipo === "aviso-chegou" && ehCategoria(dados.categoria) && document.visibilityState === "visible") {
        void avisoChegou(dados.categoria);
      }
    }
    navigator.serviceWorker?.addEventListener("message", aoReceber);
    return () => navigator.serviceWorker?.removeEventListener("message", aoReceber);
  }, []);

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
