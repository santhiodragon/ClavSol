"use client";

import { useState } from "react";
import { criarClienteNavegador } from "@/lib/supabase/client";

// Botão "Entrar com Google": abre o login do Google e volta para /auth/callback
export function BotaoGoogle() {
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function entrar() {
    setCarregando(true);
    setErro(null);
    // Veio pelo link de convite de alguém? Guarda o código até terminar o
    // cadastro (lido no servidor ao salvar o perfil). Vale por 1 dia.
    const convite = new URLSearchParams(window.location.search).get("convite");
    if (convite && /^[0-9a-f]{8}$/.test(convite)) {
      document.cookie = `convite=${convite}; Max-Age=86400; Path=/; SameSite=Lax; Secure`;
    }
    // Na volta do Google, não repetir a abertura (ver app/layout.tsx)
    try {
      sessionStorage.setItem("pular-abertura", "1");
    } catch {
      // sem sessionStorage: a abertura só toca de novo, sem problema
    }
    const supabase = criarClienteNavegador();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
    if (error) {
      try {
        sessionStorage.removeItem("pular-abertura");
      } catch {}
      setErro("Não deu para abrir o login do Google. Tente de novo.");
      setCarregando(false);
    }
    // Se deu certo, o navegador já está indo para o Google.
  }

  return (
    <div className="w-full">
      <button
        type="button"
        onClick={entrar}
        disabled={carregando}
        className="flex w-full items-center justify-center gap-3 rounded-2xl bg-texto px-5 py-4 text-base font-semibold text-fundo transition hover:bg-white disabled:opacity-60"
      >
        <IconeGoogle />
        {carregando ? "Abrindo o Google…" : "Entrar com Google"}
      </button>
      {erro && (
        <p role="alert" className="mt-3 text-center text-sm text-perigo">
          {erro}
        </p>
      )}
    </div>
  );
}

function IconeGoogle() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}
