"use client";

import { useState, useSyncExternalStore } from "react";
import { assinarInstalar, instalarAgora, situacaoInstalar } from "@/lib/instalacao";

// Convite para instalar o Tá Livre? na tela inicial do celular.
//  - "destaque": cartão no topo da agenda (dá para dispensar por 14 dias)
//  - "perfil": sempre no Perfil (enquanto não estiver instalado)
// No Android abre a janela de instalação do próprio Chrome; no iPhone
// mostra o passo a passo do Safari.

const CHAVE_DISPENSA = "instalar-dispensado-em";
const DIAS_DISPENSA = 14;

function dispensadoRecentemente() {
  try {
    const em = Number(localStorage.getItem(CHAVE_DISPENSA));
    return em > 0 && Date.now() - em < DIAS_DISPENSA * 24 * 60 * 60 * 1000;
  } catch {
    return false;
  }
}

export function InstalarApp({ variante }: { variante: "destaque" | "perfil" }) {
  const situacao = useSyncExternalStore(assinarInstalar, situacaoInstalar, () => "carregando" as const);
  const [passoAPasso, setPassoAPasso] = useState(false);
  const [dispensado, setDispensado] = useState(() =>
    typeof window === "undefined" ? false : variante === "destaque" && dispensadoRecentemente(),
  );

  // No Perfil também ajuda quem usa outro navegador (sem o aviso automático)
  const mostrar =
    situacao === "pode" || situacao === "iphone" || (variante === "perfil" && situacao === "indisponivel");
  if (!mostrar || dispensado) return null;

  async function instalar() {
    if (situacao === "pode") await instalarAgora();
    else setPassoAPasso((v) => !v);
  }

  function dispensar() {
    try {
      localStorage.setItem(CHAVE_DISPENSA, String(Date.now()));
    } catch {
      // sem localStorage: só esconde agora
    }
    setDispensado(true);
  }

  return (
    <section
      aria-label="Instalar o app"
      className="relative overflow-hidden rounded-2xl border border-destaque/40 bg-gradient-to-br from-destaque/15 via-cartao to-cartao p-4"
    >
      {variante === "destaque" && (
        <button
          type="button"
          onClick={dispensar}
          aria-label="Agora não"
          className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full text-lg text-suave hover:text-texto"
        >
          ×
        </button>
      )}
      <div className="flex items-center gap-4 pr-6">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icone-192.png" alt="" width={56} height={56} className="h-14 w-14 shrink-0 rounded-2xl" />
        <div className="min-w-0">
          <p className="font-semibold">Instale o Tá Livre?</p>
          <p className="mt-0.5 text-sm leading-snug text-suave">
            {situacao === "iphone"
              ? "Abre direto da tela inicial, em tela cheia, como um app."
              : "Abre direto da tela inicial, mais rápido, e com o baixão na abertura."}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={instalar}
        aria-expanded={situacao === "pode" ? undefined : passoAPasso}
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-destaque px-4 py-3 font-semibold text-sobre-destaque hover:bg-destaque-forte"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
        </svg>
        Instalar o app
      </button>

      {passoAPasso && (
        <ol className="mt-4 space-y-2 rounded-xl bg-fundo/50 p-4 text-sm leading-relaxed">
          {situacao === "iphone" ? (
            <>
              <li>
                1. No Safari, toque em <strong>Compartilhar</strong> (o quadrado com a seta ↑).
              </li>
              <li>
                2. Role e toque em <strong>Adicionar à Tela de Início</strong>.
              </li>
              <li>
                3. Toque em <strong>Adicionar</strong>. Pronto!
              </li>
            </>
          ) : (
            <>
              <li>
                1. Abra o site no <strong>Chrome</strong> (é onde funciona melhor).
              </li>
              <li>
                2. Toque no menu <strong>⋮</strong> no canto de cima.
              </li>
              <li>
                3. Toque em <strong>Instalar app</strong> ou <strong>Adicionar à tela inicial</strong>.
              </li>
            </>
          )}
        </ol>
      )}

      <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-xs text-suave">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M12 3l7 3v5c0 4.5-3 8.5-7 10-4-1.5-7-5.5-7-10V6z" />
          <path d="M9 12l2 2 4-4" />
        </svg>
        Grátis e seguro: vem direto deste site, sem loja e sem pedir permissões.
      </p>
    </section>
  );
}
