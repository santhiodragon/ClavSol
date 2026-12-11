"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { toque } from "@/lib/sons";

// Arrastar para o lado troca de tela: Agenda ⇄ Buscar ⇄ Perfil.
//  - A tela acompanha o dedo; soltando depois de ~1/4 da tela (ou com um
//    "peteleco" rápido), vai para a aba vizinha. Se não, volta pro lugar.
//  - Só nas 3 telas principais (dentro de um show, por exemplo, não).
//  - Não atrapalha: rolar a página, campos de texto, a roda de horário
//    (data-sem-arrasto) nem o gesto de "voltar" da beirada do celular.

const ABAS = ["/agenda", "/buscar", "/perfil"];
const BEIRADA = 24; // px da borda reservados para o gesto do sistema
const DURACAO = 200; // ms das animações

function ignorarToque(alvo: EventTarget | null) {
  if (!(alvo instanceof Element)) return true;
  if (alvo.closest("input, textarea, select, [contenteditable], [data-sem-arrasto], dialog")) return true;
  // Algo que rola para o lado (lista horizontal): deixa rolar
  for (let el: Element | null = alvo; el && el !== document.body; el = el.parentElement) {
    const estilo = getComputedStyle(el);
    if (/(auto|scroll)/.test(estilo.overflowX) && el.scrollWidth > el.clientWidth) return true;
  }
  return false;
}

export function ArrastarEntreAbas({ children, abas = ABAS }: { children: ReactNode; abas?: string[] }) {
  const router = useRouter();
  const caminho = usePathname();
  const caixa = useRef<HTMLDivElement>(null);
  const indice = abas.indexOf(caminho);
  const chegandoDe = useRef<1 | -1 | 0>(0); // de que lado a tela nova entra

  // Tela nova entrando pelo lado certo depois de um arrasto
  useEffect(() => {
    const el = caixa.current;
    const lado = chegandoDe.current;
    if (!el || lado === 0) return;
    chegandoDe.current = 0;
    el.style.transition = "none";
    el.style.transform = "";
    el.style.opacity = "";
    el.animate(
      [
        { transform: `translateX(${lado * 18}%)`, opacity: 0 },
        { transform: "translateX(0)", opacity: 1 },
      ],
      { duration: DURACAO + 40, easing: "cubic-bezier(.2,.8,.2,1)" },
    );
  }, [caminho]);

  useEffect(() => {
    const atual = caixa.current;
    if (!atual || indice === -1) return;
    const el: HTMLDivElement = atual;
    const semAnimacao = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let x0 = 0;
    let y0 = 0;
    let t0 = 0;
    let dx = 0;
    let modo: "talvez" | "lado" | "nada" = "nada";

    const mover = (px: number, comTransicao: boolean) => {
      el.style.transition = comTransicao ? `transform ${DURACAO}ms cubic-bezier(.2,.8,.2,1), opacity ${DURACAO}ms` : "none";
      el.style.transform = px ? `translateX(${px}px)` : "";
      el.style.opacity = px ? String(Math.max(0.35, 1 - Math.abs(px) / (window.innerWidth * 1.2))) : "";
    };

    function inicio(e: TouchEvent) {
      const t = e.touches[0];
      modo = "nada";
      if (e.touches.length !== 1 || t.clientX < BEIRADA || t.clientX > window.innerWidth - BEIRADA) return;
      if (ignorarToque(e.target)) return;
      x0 = t.clientX;
      y0 = t.clientY;
      t0 = performance.now();
      dx = 0;
      modo = "talvez";
    }

    function movimento(e: TouchEvent) {
      if (modo === "nada") return;
      const t = e.touches[0];
      const ddx = t.clientX - x0;
      const ddy = t.clientY - y0;
      if (modo === "talvez") {
        if (Math.abs(ddx) < 10 && Math.abs(ddy) < 10) return;
        // Decide uma vez: mais para o lado do que para baixo = troca de tela
        modo = Math.abs(ddx) > Math.abs(ddy) * 1.3 ? "lado" : "nada";
        if (modo === "nada") return;
        x0 = t.clientX; // começa a contar daqui (sem "pulo")
      }
      dx = t.clientX - x0;
      const vizinha = abas[indice + (dx < 0 ? 1 : -1)];
      // Sem tela daquele lado: só "estica" um pouquinho (elástico)
      mover(vizinha ? dx * 0.6 : dx * 0.12, false);
    }

    function fim() {
      if (modo !== "lado") {
        modo = "nada";
        return;
      }
      modo = "nada";
      const velocidade = Math.abs(dx) / Math.max(1, performance.now() - t0); // px/ms
      const direcao = dx < 0 ? 1 : -1; // 1 = próxima aba (direita)
      const vizinha = abas[indice + direcao];
      const passou = Math.abs(dx) > window.innerWidth * 0.25 || (Math.abs(dx) > 40 && velocidade > 0.45);
      if (!vizinha || !passou) {
        mover(0, true); // volta pro lugar
        return;
      }
      toque();
      navigator.vibrate?.(8);
      // Acende a aba certa na barra de baixo na mesma hora
      window.dispatchEvent(new CustomEvent("aba-escolhida", { detail: vizinha }));
      chegandoDe.current = direcao === 1 ? 1 : -1;
      if (semAnimacao) {
        mover(0, false);
        router.push(vizinha);
        return;
      }
      mover(-direcao * window.innerWidth * 0.5, true);
      el.style.opacity = "0";
      window.setTimeout(() => router.push(vizinha), DURACAO * 0.6);
      // Segurança: se a navegação não acontecer, a tela volta
      window.setTimeout(() => {
        if (el.style.opacity === "0") mover(0, true);
      }, 4000);
    }

    el.addEventListener("touchstart", inicio, { passive: true });
    el.addEventListener("touchmove", movimento, { passive: true });
    el.addEventListener("touchend", fim);
    el.addEventListener("touchcancel", fim);
    return () => {
      el.removeEventListener("touchstart", inicio);
      el.removeEventListener("touchmove", movimento);
      el.removeEventListener("touchend", fim);
      el.removeEventListener("touchcancel", fim);
    };
  }, [indice, router, abas]);

  // touch-action: o navegador cuida da rolagem vertical e do zoom; o
  // movimento para o lado fica com a gente (sem travar a rolagem).
  return (
    // min-h: o arrasto funciona na tela toda, mesmo onde não tem conteúdo
    <div ref={caixa} className={indice === -1 ? undefined : "min-h-[calc(100dvh-11rem)] touch-pan-y touch-pinch-zoom"}>
      {children}
    </div>
  );
}
