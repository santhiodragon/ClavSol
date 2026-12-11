"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

// Barra de abas fixa no rodapé: Agenda | Buscar | Perfil
const ABAS = [
  { href: "/agenda", rotulo: "Agenda", icone: IconeAgenda },
  { href: "/buscar", rotulo: "Buscar", icone: IconeBuscar },
  { href: "/perfil", rotulo: "Perfil", icone: IconePerfil },
] as const;

export function BarraNavegacao() {
  const caminho = usePathname();
  // A aba escolhida (tocando ou arrastando) acende na hora, sem esperar a
  // tela nova chegar. Assim que o endereço muda, ela é esquecida e volta a
  // valer o endereço — senão uma escolha antiga "grudava" ao voltar.
  const [tocada, setTocada] = useState<{ de: string; para: string } | null>(null);
  const [caminhoVisto, setCaminhoVisto] = useState(caminho);
  if (caminhoVisto !== caminho) {
    setCaminhoVisto(caminho);
    setTocada(null);
  }
  // Perfil de outro músico fica "dentro" da aba Buscar
  const naAba = caminho.startsWith("/musico/") ? "/buscar" : caminho;
  const atual = tocada && tocada.de === caminho ? tocada.para : naAba;

  // Arrastar para o lado também avisa qual aba vai abrir
  useEffect(() => {
    function aoEscolher(e: Event) {
      const para = (e as CustomEvent<string>).detail;
      if (typeof para === "string") setTocada({ de: window.location.pathname, para });
    }
    window.addEventListener("aba-escolhida", aoEscolher);
    return () => window.removeEventListener("aba-escolhida", aoEscolher);
  }, []);

  return (
    <nav
      aria-label="Navegação principal"
      className="fixed inset-x-0 bottom-0 z-10 border-t border-borda bg-fundo/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
    >
      <ul className="mx-auto flex max-w-md">
        {ABAS.map(({ href, rotulo, icone: Icone }) => {
          const ativa = atual === href || atual.startsWith(`${href}/`);
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={ativa ? "page" : undefined}
                prefetch={true} // as 3 abas ficam pré-carregadas: troca instantânea
                onClick={() => setTocada({ de: caminho, para: href })}
                className={`flex flex-col items-center gap-1 py-3 text-xs font-medium ${
                  ativa ? "text-destaque" : "text-suave hover:text-texto"
                }`}
              >
                <Icone />
                {rotulo}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

const svg = {
  width: 24,
  height: 24,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

function IconeAgenda() {
  return (
    <svg {...svg}>
      <rect x="3" y="4" width="18" height="17" rx="2" />
      <path d="M8 2v4M16 2v4M3 10h18" />
    </svg>
  );
}

function IconeBuscar() {
  return (
    <svg {...svg}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}

function IconePerfil() {
  return (
    <svg {...svg}>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" />
    </svg>
  );
}
