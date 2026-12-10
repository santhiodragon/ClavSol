"use client";

import { useState, useSyncExternalStore, useTransition } from "react";
import { testarAviso } from "@/lib/acoesAvisos";
import { assinarAvisos, desligarAvisos, ligarAvisos, situacaoAvisos } from "@/lib/avisos";
import { assinarInstalar, situacaoInstalar } from "@/lib/instalacao";

// Botão de avisos no celular.
//  - "destaque": cartão na agenda, só enquanto estiver desligado (dá para dispensar)
//  - "perfil":   controle completo (ligar, desligar, testar)

const CHAVE_DISPENSA = "avisos-dispensado-em";
const DIAS_DISPENSA = 14;

function dispensadoRecentemente() {
  try {
    const em = Number(localStorage.getItem(CHAVE_DISPENSA));
    return em > 0 && Date.now() - em < DIAS_DISPENSA * 24 * 60 * 60 * 1000;
  } catch {
    return false;
  }
}

function IconeSino({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8" />
      <path d="M10 20a2 2 0 0 0 4 0" />
    </svg>
  );
}

const O_QUE_AVISA = [
  "Na véspera de cada show",
  "Quando alguém precisa de você numa data livre",
  "Segunda, se a agenda estiver parada",
];

export function AtivarAvisos({ variante }: { variante: "destaque" | "perfil" }) {
  const situacao = useSyncExternalStore(assinarAvisos, situacaoAvisos, () => "carregando" as const);
  // Na agenda, um cartão por vez: primeiro "instalar", depois "avisos"
  const instalar = useSyncExternalStore(assinarInstalar, situacaoInstalar, () => "carregando" as const);
  const [dispensado, setDispensado] = useState(() =>
    typeof window === "undefined" ? false : variante === "destaque" && dispensadoRecentemente(),
  );
  const [ocupado, iniciar] = useTransition();
  const [recado, setRecado] = useState<string | null>(null);

  if (situacao === "carregando") return null;
  if (variante === "destaque" && (situacao !== "desligado" || dispensado)) return null;
  if (variante === "destaque" && (instalar === "pode" || instalar === "iphone" || instalar === "carregando")) return null;
  if (variante === "perfil" && situacao === "sem-suporte") return null;

  function ligar() {
    setRecado(null);
    iniciar(async () => {
      const ok = await ligarAvisos().catch(() => false);
      if (!ok && Notification.permission !== "denied") setRecado("Não deu para ligar agora. Tente de novo.");
      if (ok) await testarAviso().catch(() => 0);
    });
  }

  function desligar() {
    setRecado(null);
    iniciar(async () => {
      await desligarAvisos().catch(() => {});
    });
  }

  function testar() {
    setRecado(null);
    iniciar(async () => {
      const n = await testarAviso().catch(() => 0);
      setRecado(n > 0 ? "Aviso enviado! Deve chegar em alguns segundos." : "Não chegou nada? Desligue e ligue de novo.");
    });
  }

  function dispensar() {
    try {
      localStorage.setItem(CHAVE_DISPENSA, String(Date.now()));
    } catch {
      // sem localStorage: só esconde agora
    }
    setDispensado(true);
  }

  // Cartão da agenda
  if (variante === "destaque") {
    return (
      <section aria-label="Avisos no celular" className="relative rounded-2xl border border-borda bg-cartao p-4">
        <button
          type="button"
          onClick={dispensar}
          aria-label="Agora não"
          className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full text-lg text-suave hover:text-texto"
        >
          ×
        </button>
        <div className="flex items-start gap-3 pr-6">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-destaque/15 text-destaque">
            <IconeSino className="h-6 w-6" />
          </span>
          <div>
            <p className="font-semibold">Ligue os avisos no celular</p>
            <p className="mt-0.5 text-sm leading-snug text-suave">
              Lembrete na véspera do show e aviso na hora quando alguém precisar de você.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={ligar}
          disabled={ocupado}
          className="mt-4 w-full rounded-xl bg-destaque px-4 py-3 font-semibold text-sobre-destaque hover:bg-destaque-forte disabled:opacity-60"
        >
          {ocupado ? "Ligando…" : "Ligar avisos"}
        </button>
        {recado && <p className="mt-2 text-center text-sm text-perigo">{recado}</p>}
      </section>
    );
  }

  // Perfil: controle completo
  return (
    <section aria-label="Avisos no celular" className="rounded-2xl border border-borda bg-cartao p-4">
      <div className="flex items-center gap-3">
        <span
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${situacao === "ligado" ? "bg-livre/15 text-livre" : "bg-destaque/15 text-destaque"}`}
        >
          <IconeSino className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold">Avisos no celular</p>
          <p className="text-sm text-suave">
            {situacao === "ligado"
              ? "Ligados neste celular"
              : situacao === "bloqueado"
                ? "Bloqueados nos ajustes do celular"
                : situacao === "instalar"
                  ? "No iPhone, precisa instalar o app antes"
                  : "Desligados"}
          </p>
        </div>
        {situacao === "ligado" && (
          <button
            type="button"
            onClick={desligar}
            disabled={ocupado}
            className="rounded-lg border border-borda px-3 py-1.5 text-sm text-suave hover:text-texto"
          >
            Desligar
          </button>
        )}
      </div>

      <ul className="mt-3 space-y-1 text-sm text-suave">
        {O_QUE_AVISA.map((item) => (
          <li key={item} className="flex gap-2">
            <span aria-hidden="true" className="text-destaque">
              •
            </span>
            {item}
          </li>
        ))}
      </ul>

      {situacao === "desligado" && (
        <button
          type="button"
          onClick={ligar}
          disabled={ocupado}
          className="mt-4 w-full rounded-xl bg-destaque px-4 py-3 font-semibold text-sobre-destaque hover:bg-destaque-forte disabled:opacity-60"
        >
          {ocupado ? "Ligando…" : "Ligar avisos"}
        </button>
      )}
      {situacao === "ligado" && (
        <button
          type="button"
          onClick={testar}
          disabled={ocupado}
          className="mt-4 w-full rounded-xl border border-borda px-4 py-2.5 text-sm font-medium hover:border-suave disabled:opacity-60"
        >
          {ocupado ? "Enviando…" : "Mandar um aviso de teste"}
        </button>
      )}
      {situacao === "bloqueado" && (
        <p className="mt-3 rounded-xl bg-fundo/50 p-3 text-sm leading-relaxed">
          Para liberar: abra os <strong>ajustes do navegador</strong> (ou do app), procure <strong>Notificações</strong>{" "}
          e permita para o Tá Livre?. Depois volte aqui.
        </p>
      )}
      {situacao === "instalar" && (
        <p className="mt-3 rounded-xl bg-fundo/50 p-3 text-sm leading-relaxed">
          O iPhone só manda avisos de apps que estão na tela inicial. Instale o app (botão acima), abra pelo ícone e
          ligue aqui.
        </p>
      )}
      {recado && <p className="mt-2 text-center text-sm text-suave">{recado}</p>}
    </section>
  );
}
