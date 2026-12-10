"use client";

import { useEffect, useRef, useState } from "react";
import { Logo } from "@/components/Logo";
import { criarSomBaixo } from "@/lib/somBaixo";

// Abertura "Corda": uma corda dourada é tocada, vibra e se abre nas 5 linhas
// da pauta; o nome entra em foco e a clave é escrita como uma assinatura.
// Na saída, a pauta volta a ser uma corda e a tela se abre como uma cortina.
// Toca toda vez que o site é aberto (navegar dentro do app não repete).
// Tocar na tela pula para a saída.

const FIM = 5.1; // segundos de animação no total
const INICIO_SAIDA = 3.6; // quando a saída começa (usado no "pular")

// ---------- utilidades de tempo ----------
const limitar = (x: number) => Math.min(1, Math.max(0, x));
const janela = (t: number, ini: number, dur: number) => limitar((t - ini) / dur);
const suave = (x: number) => 1 - Math.pow(1 - x, 3);
const suaveDupla = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const mix = (a: number, b: number, x: number) => a + (b - a) * x;

// Corda presa nas pontas vibrando (onda estacionária)
function corda(x0: number, x1: number, y: number, amp: number, fase: number) {
  let d = "";
  for (let k = 0; k <= 48; k++) {
    const u = k / 48;
    const yy = y + amp * Math.sin(Math.PI * u) * Math.cos(fase);
    d += `${k ? " L" : "M"}${mix(x0, x1, u).toFixed(2)} ${yy.toFixed(2)}`;
  }
  return d;
}

type Geo = { cx: number; cy: number; meia: number; espaco: number; meiaTela: number };

export function Abertura() {
  const [ativa, setAtiva] = useState(true);
  const raiz = useRef<HTMLDivElement>(null);
  const pular = useRef<() => void>(() => {});

  useEffect(() => {
    const el = raiz.current;
    if (!el) return;
    // Tocou há menos de 1 minuto (classe posta pelo script do <head>): o CSS
    // já esconde a abertura, então nem roda a animação
    if (document.documentElement.classList.contains("sem-abertura")) return;
    try {
      localStorage.setItem("abertura-em", String(Date.now()));
    } catch {
      // navegador sem localStorage: segue normal
    }

    const $ = <T extends Element>(s: string) => el.querySelector(s) as T;
    const cima = $<HTMLElement>(".abertura-metade.cima");
    const baixo = $<HTMLElement>(".abertura-metade.baixo");
    const linhas = Array.from(el.querySelectorAll<SVGPathElement>(".abertura-cordas path"));
    const marca = $<HTMLElement>(".logo-marca");
    const palavra = $<HTMLElement>(".logo-palavra");
    const traco = $<SVGPathElement>(".traco");
    const bola = $<SVGElement>(".bola");
    const ponto = $<SVGElement>(".ponto");
    const slogan = $<HTMLElement>(".logo-slogan");

    let geo: Geo | null = null;
    let quadroId = 0;
    let t0 = 0;
    let deslocamento = 0; // usado para pular direto para a saída
    let som: ReturnType<typeof criarSomBaixo> | null = null;
    let tentouSom = false;

    function medir() {
      const r = marca.getBoundingClientRect();
      const fonte = parseFloat(getComputedStyle(marca).fontSize);
      geo = {
        cx: r.left + r.width / 2,
        cy: r.top + r.height / 2,
        meia: r.width / 2,
        espaco: fonte * 0.1775, // mesmo espaçamento da pauta estática
        meiaTela: window.innerWidth / 2 + 4,
      };
    }

    function desenhar(t: number) {
      if (!geo) return;
      const g = geo;
      const nasce = suave(janela(t, 0.1, 0.55)); // corda nasce do centro
      const vib = t > 0.55 ? 9 * Math.exp(-(t - 0.55) * 3.2) : 0; // vibração amortecida
      const abre = suaveDupla(janela(t, 1.05, 0.7)); // vira 5 linhas
      const junta = suaveDupla(janela(t, 3.85, 0.45)); // volta a ser 1 linha
      const estica = suaveDupla(janela(t, 4.15, 0.35)); // corda vai até as bordas
      const cortina = suaveDupla(janela(t, 4.3, 0.7)); // tela se abre

      const meia = mix(mix(0, g.meia, nasce), g.meiaTela, estica);
      const dourado = limitar(1 - abre + junta);
      linhas.forEach((p, i) => {
        const y = mix(g.cy, g.cy + (i - 2) * g.espaco, abre * (1 - junta));
        const amp = vib * (1 - abre) * (i % 2 ? -1 : 1);
        p.setAttribute("d", corda(g.cx - meia, g.cx + meia, y, amp, t * 55));
        p.setAttribute("stroke", dourado > 0.5 ? "var(--color-destaque)" : "var(--color-texto)");
        p.setAttribute("stroke-width", String(mix(1, 1.6, dourado)));
        p.style.opacity = String(mix(0.16, 0.9, dourado) * (nasce > 0 ? 1 : 0) * (1 - cortina));
      });

      // Nome entra em foco, com o espaçamento das letras fechando
      const foco = suave(janela(t, 1.35, 0.9));
      const sai = suaveDupla(janela(t, 3.7, 0.4));
      palavra.style.opacity = String(foco * (1 - sai));
      palavra.style.filter = `blur(${mix(10, 0, foco) + sai * 6}px)`;
      palavra.style.letterSpacing = `${mix(0.22, -0.035, foco)}em`;

      // Clave escrita como assinatura
      const escreve = suaveDupla(janela(t, 1.85, 0.9));
      traco.style.strokeDasharray = "1 1";
      traco.style.strokeDashoffset = String(1 - escreve);
      traco.style.opacity = String(escreve > 0 ? 1 - sai : 0);
      bola.style.opacity = String(janela(t, 1.85, 0.2) * (1 - sai));
      ponto.style.opacity = String(janela(t, 2.6, 0.3) * (1 - sai));

      // Slogan
      const s = suave(janela(t, 2.55, 0.7));
      slogan.style.opacity = String(s * (1 - suaveDupla(janela(t, 3.6, 0.35))));
      slogan.style.transform = `translateY(${mix(6, 0, s)}px)`;
      slogan.style.letterSpacing = `${mix(0.4, 0.22, s)}em`;

      cima.style.transform = `translateY(${-cortina * 100}%)`;
      baixo.style.transform = `translateY(${cortina * 100}%)`;
    }

    function laco(agora: number) {
      const t = (agora - t0) / 1000 + deslocamento;
      desenhar(t);
      // O "baixão" junto com a corda vibrando (tenta 1 vez sozinho)
      if (t >= 0.5 && !tentouSom) {
        tentouSom = true;
        som?.tocar();
      }
      if (t < FIM) quadroId = requestAnimationFrame(laco);
      else setAtiva(false);
    }

    // Quem pede menos movimento: logo parada por um instante e some
    const reduzido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let cancelado = false;
    let timer = 0;
    document.fonts.ready.then(() => {
      if (cancelado) return;
      medir();
      if (reduzido) {
        desenhar(3.0);
        timer = window.setTimeout(() => {
          el.style.transition = "opacity 0.4s";
          el.style.opacity = "0";
          timer = window.setTimeout(() => setAtiva(false), 400);
        }, 900);
        pular.current = () => setAtiva(false);
        return;
      }
      t0 = performance.now();
      som = criarSomBaixo();
      pular.current = () => {
        som?.tocar(); // se o navegador bloqueou o som, o toque na tela libera
        const t = (performance.now() - t0) / 1000 + deslocamento;
        if (t < INICIO_SAIDA) deslocamento += INICIO_SAIDA - t;
      };
      quadroId = requestAnimationFrame(laco);
    });

    const aoRedimensionar = () => medir();
    window.addEventListener("resize", aoRedimensionar);
    return () => {
      cancelado = true;
      cancelAnimationFrame(quadroId);
      som?.fechar();
      clearTimeout(timer);
      window.removeEventListener("resize", aoRedimensionar);
    };
  }, []);

  if (!ativa) return null;

  return (
    <div ref={raiz} className="abertura" onClick={() => pular.current()} aria-hidden="true">
      <div className="abertura-metade cima" />
      <div className="abertura-metade baixo" />
      <svg className="abertura-cordas" fill="none" strokeLinecap="round">
        <path />
        <path />
        <path />
        <path />
        <path />
      </svg>
      <Logo />
    </div>
  );
}
