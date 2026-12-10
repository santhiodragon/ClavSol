"use client";

import { useEffect, useRef, useState } from "react";
import { Logo } from "@/components/Logo";
import { criarSomBaixo } from "@/lib/somBaixo";

// Abertura "Corda": uma corda dourada é tocada (o baixão), vibra e se abre
// em 5 linhas, como cordas de harpa, que viram a pauta; o nome entra em foco e a clave é escrita como uma assinatura.
// Na saída, a pauta volta a ser uma corda e a tela se abre como uma cortina.
//
// - Toca toda vez que o site é aberto (navegar dentro do app não repete).
//   Só não toca na volta do login com o Google (ver BotaoGoogle).
// - Só começa quando a página está de fato na tela: o Chrome às vezes carrega
//   o site escondido antes da pessoa abrir (pré-carregamento), e aí a
//   animação "rodava" sem ninguém ver.
// - A logo completa fica ~3 s na tela. Um toque pula direto para a saída.
// - Som: o navegador do celular bloqueia som até a 1ª interação (regra do
//   Chrome/Safari, vale para qualquer site). Se bloqueou, aparece "toque para
//   ouvir": o 1º toque toca o baixão e a pauta vibra, SEM pular a abertura.
//   Daí em diante, um toque pula. (App instalado na tela inicial toca sozinho.)

const ESPERA = 2.6; // tempo extra com a logo completa parada (≈3 s no total)
const INICIO_SAIDA = 3.6 + ESPERA; // quando a saída começa (usado no "pular")
const FIM = 5.1 + ESPERA; // segundos de animação no total
const HORA_DO_SOM = 0.5; // o baixo soa junto com a corda vibrando

// ---------- utilidades de tempo ----------
const limitar = (x: number) => Math.min(1, Math.max(0, x));
const janela = (t: number, ini: number, dur: number) => limitar((t - ini) / dur);
const suave = (x: number) => 1 - Math.pow(1 - x, 3);
const suaveDupla = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const mix = (a: number, b: number, x: number) => a + (b - a) * x;
// Mola: passa um pouquinho do ponto e volta (as linhas "assentam" na pauta)
const mola = (x: number) => (x <= 0 ? 0 : 1 + 2.4 * Math.pow(x - 1, 3) + 1.4 * Math.pow(x - 1, 2));
// Dourado da corda → cor do texto (a pauta, depois de aberta)
const DOURADO = [245, 184, 61];
const CREME = [245, 239, 230];
const corEntre = (x: number) =>
  `rgb(${DOURADO.map((d, i) => Math.round(mix(CREME[i], d, x))).join(",")})`;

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

// Chama `pronto` quando a página estiver visível de verdade
function quandoNaTela(pronto: () => void) {
  const doc = document as Document & { prerendering?: boolean };
  if (doc.prerendering) {
    document.addEventListener("prerenderingchange", () => quandoNaTela(pronto), { once: true });
  } else if (document.visibilityState === "hidden") {
    const aoMudar = () => {
      if (document.visibilityState === "visible") {
        document.removeEventListener("visibilitychange", aoMudar);
        pronto();
      }
    };
    document.addEventListener("visibilitychange", aoMudar);
  } else {
    pronto();
  }
}

type Geo = { cx: number; cy: number; meia: number; espaco: number; meiaTela: number };

export function Abertura() {
  const [ativa, setAtiva] = useState(true);
  const raiz = useRef<HTMLDivElement>(null);
  const aoTocar = useRef<() => void>(() => {});

  useEffect(() => {
    const el = raiz.current;
    if (!el) return;
    // Volta do login (classe posta pelo script do <head>): o CSS já esconde
    if (document.documentElement.classList.contains("sem-abertura")) return;

    const $ = <T extends Element>(s: string) => el.querySelector(s) as T;
    const cima = $<HTMLElement>(".abertura-metade.cima");
    const baixo = $<HTMLElement>(".abertura-metade.baixo");
    const linhas = Array.from(el.querySelectorAll<SVGPathElement>(".abertura-cordas path"));
    const marca = $<HTMLElement>(".logo-marca");
    const palavra = $<HTMLElement>(".logo-palavra");
    const traco = $<SVGPathElement>(".traco");
    const ponto = $<SVGElement>(".ponto");
    const slogan = $<HTMLElement>(".logo-slogan");
    const dica = $<HTMLElement>(".abertura-dica");

    let geo: Geo | null = null;
    let quadroId = 0;
    let t = 0; // tempo da animação em segundos
    let ultimoQuadro = 0;
    let belisco = -10; // quando a pessoa "tocou a pauta" (para vibrar junto com o som)
    let som: ReturnType<typeof criarSomBaixo> | null = null;
    let tentouSom = false;
    let cancelado = false;
    let timer = 0;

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
      const vibToque = t > belisco ? 4 * Math.exp(-(t - belisco) * 3) : 0; // pauta tocada
      const junta = suaveDupla(janela(t, 3.85 + ESPERA, 0.45)); // volta a ser 1 linha
      const estica = suaveDupla(janela(t, 4.15 + ESPERA, 0.35)); // corda vai até as bordas
      const cortina = suaveDupla(janela(t, 4.3 + ESPERA, 0.7)); // tela se abre

      const meia = mix(mix(0, g.meia, nasce), g.meiaTela, estica);
      // A corda se abre em 5 (as de fora saem por último), cada linha vibrando
      // como uma corda de harpa, e só depois o dourado vira a pauta discreta
      const dourado = limitar(1 - suaveDupla(janela(t, 1.9, 0.8)) + junta);
      const vibAbre = t > 1.0 ? 3.2 * Math.exp(-(t - 1.0) * 2.6) : 0;
      linhas.forEach((p, i) => {
        const distancia = Math.abs(i - 2);
        const abre = mola(janela(t, 1.0 + distancia * 0.07, 0.85));
        const y = mix(g.cy, g.cy + (i - 2) * g.espaco, abre * (1 - junta));
        const amp = (vib * (1 - limitar(abre)) + vibAbre * (distancia ? 1 : 0.5) + vibToque) * (i % 2 ? -1 : 1);
        p.setAttribute("d", corda(g.cx - meia, g.cx + meia, y, amp, t * (52 + i * 7) + i));
        p.setAttribute("stroke", corEntre(dourado));
        p.setAttribute("stroke-width", String(mix(1, 1.6, dourado)));
        p.style.opacity = String(mix(0.32, 0.9, dourado) * (nasce > 0 ? 1 : 0) * (1 - cortina));
      });

      // Nome entra em foco, com o espaçamento das letras fechando
      const foco = suave(janela(t, 1.35, 0.9));
      const sai = suaveDupla(janela(t, 3.7 + ESPERA, 0.4));
      palavra.style.opacity = String(foco * (1 - sai));
      palavra.style.filter = `blur(${mix(10, 0, foco) + sai * 6}px)`;
      palavra.style.letterSpacing = `${mix(0.22, -0.03, foco)}em`; // -0.03em = o da logo parada

      // Clave escrita como assinatura
      const escreve = suaveDupla(janela(t, 1.85, 0.9));
      // A clave aparece de cima pra baixo, como se fosse escrita
      traco.style.clipPath = `inset(0 0 ${(1 - escreve) * 100}% 0)`;
      traco.style.opacity = String(escreve > 0 ? 1 - sai : 0);
      ponto.style.opacity = String(janela(t, 2.6, 0.3) * (1 - sai));

      // Slogan
      const s = suave(janela(t, 2.55, 0.7));
      slogan.style.opacity = String(s * (1 - suaveDupla(janela(t, 3.6 + ESPERA, 0.35))));
      slogan.style.transform = `translateY(${mix(6, 0, s)}px)`;
      slogan.style.letterSpacing = `${mix(0.4, 0.22, s)}em`;

      // "toque para ouvir": só se o som ainda não tocou (celular bloqueou)
      const semSom = som?.pode() ?? false;
      const alvoDica = semSom && t > 1.4 && t < INICIO_SAIDA ? 1 : 0;
      const atual = parseFloat(dica.style.opacity || "0");
      dica.style.opacity = String(atual + (alvoDica - atual) * 0.12);

      cima.style.transform = `translateY(${-cortina * 100}%)`;
      baixo.style.transform = `translateY(${cortina * 100}%)`;
    }

    function laco(agora: number) {
      // Soma o tempo quadro a quadro (no máximo 0,1 s por quadro): se a aba
      // sair da tela no meio, a animação pausa em vez de "pular" para o fim
      if (ultimoQuadro) t += Math.min(0.1, (agora - ultimoQuadro) / 1000);
      ultimoQuadro = agora;
      if (t >= HORA_DO_SOM && !tentouSom) {
        tentouSom = true;
        som?.tocar(); // tenta sozinho 1 vez
      }
      desenhar(t);
      if (t < FIM) quadroId = requestAnimationFrame(laco);
      else setAtiva(false);
    }

    function comecar() {
      if (cancelado || !el) return;
      medir();
      // Quem pede menos movimento: logo parada por um instante e some
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        desenhar(3.0);
        timer = window.setTimeout(() => {
          el.style.transition = "opacity 0.4s";
          el.style.opacity = "0";
          timer = window.setTimeout(() => setAtiva(false), 400);
        }, 900);
        aoTocar.current = () => setAtiva(false);
        return;
      }
      som = criarSomBaixo();
      aoTocar.current = () => {
        if (som?.pode()) {
          // O som estava bloqueado: o toque só libera o baixão e a pauta vibra
          som.tocar();
          belisco = t;
        } else if (t < INICIO_SAIDA) {
          t = INICIO_SAIDA; // som já tocou: o toque pula para a saída
        }
      };
      quadroId = requestAnimationFrame(laco);
    }

    document.fonts.ready.then(() => quandoNaTela(comecar));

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
    <div ref={raiz} className="abertura" onClick={() => aoTocar.current()} aria-hidden="true">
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
      <p className="abertura-dica">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
          <path d="M15.5 9a4.2 4.2 0 0 1 0 6M18.2 6.5a8 8 0 0 1 0 11" />
        </svg>
        toque para ouvir
      </p>
    </div>
  );
}
