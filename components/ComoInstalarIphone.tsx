"use client";

import { useEffect, useState } from "react";
import { navegadorIphone, type NavegadorIphone } from "@/lib/instalacao";

// Passo a passo para instalar no iPhone, numa janela que sobe de baixo.
// Os passos mudam conforme o navegador (Safari novo/antigo, Chrome, ou
// aberto de dentro do Instagram/WhatsApp, que não instala).

function Icone({ tipo }: { tipo: "pontos" | "compartilhar" | "mais" | "safari" }) {
  const base = {
    width: 22,
    height: 22,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };
  if (tipo === "pontos")
    return (
      <svg {...base}>
        <circle cx="12" cy="12" r="10" />
        <circle cx="7.5" cy="12" r="0.6" fill="currentColor" />
        <circle cx="12" cy="12" r="0.6" fill="currentColor" />
        <circle cx="16.5" cy="12" r="0.6" fill="currentColor" />
      </svg>
    );
  if (tipo === "compartilhar")
    return (
      <svg {...base}>
        <path d="M12 3v12M8 7l4-4 4 4" />
        <path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1" />
      </svg>
    );
  if (tipo === "mais")
    return (
      <svg {...base}>
        <rect x="3" y="3" width="18" height="18" rx="4" />
        <path d="M12 8v8M8 12h8" />
      </svg>
    );
  return (
    <svg {...base}>
      <circle cx="12" cy="12" r="10" />
      <path d="m15.5 8.5-2 5-5 2 2-5z" />
    </svg>
  );
}

type Passo = { icone: "pontos" | "compartilhar" | "mais" | "safari"; texto: React.ReactNode };

function passosPara(nav: NavegadorIphone): Passo[] {
  const adicionar: Passo = {
    icone: "mais",
    texto: (
      <>
        Role a lista, toque em <strong>Adicionar à Tela de Início</strong> e depois em <strong>Adicionar</strong>.
      </>
    ),
  };
  if (nav === "safari-novo")
    return [
      {
        icone: "pontos",
        texto: (
          <>
            Toque nos <strong>três pontinhos •••</strong> que ficam ao lado do endereço do site.
          </>
        ),
      },
      { icone: "compartilhar", texto: <>Toque em <strong>Compartilhar</strong>.</> },
      adicionar,
    ];
  if (nav === "safari")
    return [
      {
        icone: "compartilhar",
        texto: (
          <>
            Toque em <strong>Compartilhar</strong>: o quadrado com a seta ↑ na barra de baixo.
          </>
        ),
      },
      adicionar,
    ];
  if (nav === "chrome")
    return [
      {
        icone: "compartilhar",
        texto: (
          <>
            Toque em <strong>Compartilhar</strong>: o quadrado com a seta ↑ na barra do endereço, em cima.
          </>
        ),
      },
      adicionar,
    ];
  // Instagram, WhatsApp, Firefox etc.: precisa abrir no Safari
  return [
    {
      icone: "safari",
      texto: (
        <>
          Daqui não dá para instalar. Copie o link abaixo e abra no <strong>Safari</strong>.
        </>
      ),
    },
    {
      icone: "pontos",
      texto: (
        <>
          No Safari, toque nos <strong>três pontinhos •••</strong> (ou no ↑) e em <strong>Compartilhar</strong>.
        </>
      ),
    },
    adicionar,
  ];
}

export function ComoInstalarIphone({ aberto, aoFechar }: { aberto: boolean; aoFechar: () => void }) {
  const [copiado, setCopiado] = useState(false);

  useEffect(() => {
    if (!aberto) return;
    const aoTeclar = (e: KeyboardEvent) => e.key === "Escape" && aoFechar();
    window.addEventListener("keydown", aoTeclar);
    return () => window.removeEventListener("keydown", aoTeclar);
  }, [aberto, aoFechar]);

  if (!aberto) return null;
  // Só abre depois de um toque (nunca na 1ª pintura), então ler o navegador aqui é seguro
  const nav = navegadorIphone();
  const passos = passosPara(nav);
  const precisaSafari = nav === "dentro-app" || nav === "outro";

  async function copiarLink() {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setCopiado(true);
    } catch {
      setCopiado(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60" onClick={aoFechar} data-sem-arrasto>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Como instalar no iPhone"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-t-3xl border-t border-borda bg-cartao px-5 pb-[calc(env(safe-area-inset-bottom)+1.25rem)] pt-3"
      >
        <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-borda" aria-hidden="true" />
        <p className="text-xl font-bold">Instalar no iPhone</p>
        <p className="mt-1 text-sm text-suave">
          A Apple não deixa o site instalar sozinho, mas leva menos de 1 minuto.
        </p>

        <ol className="mt-5 space-y-4">
          {passos.map((p, i) => (
            <li key={i} className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-destaque/15 text-destaque">
                <Icone tipo={p.icone} />
              </span>
              <p className="pt-2 text-[15px] leading-snug">
                <span className="mr-1 font-semibold text-destaque">{i + 1}.</span>
                {p.texto}
              </p>
            </li>
          ))}
        </ol>

        {precisaSafari && (
          <button
            type="button"
            onClick={copiarLink}
            className="mt-5 w-full rounded-xl border border-destaque/50 px-4 py-3 font-semibold text-destaque"
          >
            {copiado ? "✓ Link copiado! Agora cole no Safari" : "Copiar o link do app"}
          </button>
        )}

        <p className="mt-5 rounded-xl bg-fundo/50 p-3 text-xs leading-relaxed text-suave">
          Depois é só abrir pelo ícone do Tá Livre? na tela inicial. É por lá que os avisos no celular funcionam no
          iPhone.
        </p>

        <button
          type="button"
          onClick={aoFechar}
          className="mt-4 w-full rounded-xl bg-destaque px-4 py-3 font-semibold text-sobre-destaque hover:bg-destaque-forte"
        >
          Entendi
        </button>
      </div>
    </div>
  );
}
