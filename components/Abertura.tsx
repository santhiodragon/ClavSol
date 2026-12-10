"use client";

import { useEffect, useState } from "react";
import { Logo } from "@/components/Logo";

// Tela de abertura: a logo anima ao abrir o site e depois "fecha".
// Toca 1 vez por sessão (abrir o app de novo toca de novo).
// Tocar na tela pula para o fechamento.

const DURACAO_ABRINDO = 2900; // ms até começar a fechar
const DURACAO_FECHANDO = 900; // ms do fechamento

export function Abertura() {
  const [fase, setFase] = useState<"abrindo" | "fechando" | "fim">("abrindo");

  useEffect(() => {
    // Marca como vista (se recarregar a página, não toca de novo nesta sessão)
    try {
      sessionStorage.setItem("abertura-vista", "1");
    } catch {
      // navegador sem sessionStorage: segue normal
    }
    const reduzido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = setTimeout(() => setFase("fechando"), reduzido ? 900 : DURACAO_ABRINDO);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (fase !== "fechando") return;
    const timer = setTimeout(() => setFase("fim"), DURACAO_FECHANDO);
    return () => clearTimeout(timer);
  }, [fase]);

  if (fase === "fim") return null;

  return (
    <div
      className={`abertura ${fase === "abrindo" ? "anima" : "fechando"}`}
      onClick={() => setFase((f) => (f === "abrindo" ? "fechando" : f))}
    >
      <Logo className="text-[clamp(48px,17vw,84px)]" />
    </div>
  );
}
