"use client";

import { useEffect, useState } from "react";
import { mensagemAgenda } from "@/lib/agendaPublica";
import { compartilharTexto } from "@/lib/compartilhar";
import { nomeDoMes, somarMeses } from "@/lib/datas";
import { ORDEM_TEMAS } from "@/lib/temasStory";

// "Divulgar minha agenda": story pronto (com o tema de cor que o músico
// escolher), link pra bio do Instagram e WhatsApp. É a "arte da agenda
// do mês" que o músico já posta — feita pelo app e sempre atualizada.

const CHAVE_TEMA = "story-tema";

// A arte é gerada no servidor (leva 1–2 s). Para a janela abrir já com
// ela pronta, o app pede antes, sem ninguém ver (fica guardada 5 min).
const pedidas = new Set<string>();
function preCarregar(url: string) {
  if (pedidas.has(url)) return;
  pedidas.add(url);
  const img = new Image();
  img.src = url;
}

function temaSalvo() {
  try {
    const t = localStorage.getItem(CHAVE_TEMA);
    return ORDEM_TEMAS.some((x) => x.id === t) ? t! : "noite";
  } catch {
    return "noite";
  }
}

export function DivulgarAgenda({ link, hoje, destaque = false }: { link: string; hoje: string; destaque?: boolean }) {
  const [aberto, setAberto] = useState(false);
  const [tema, setTema] = useState("noite");
  const mesAtual = hoje.slice(0, 7);
  // Do dia 20 em diante, já sugere o mês que vem
  const [mes, setMes] = useState(Number(hoje.slice(8)) >= 20 ? somarMeses(mesAtual, 1) : mesAtual);
  const [recado, setRecado] = useState<string | null>(null);
  const [gerando, setGerando] = useState(false);

  // Endereço completo do link (o do navegador, que muda junto com o domínio).
  // Só aparece com a janela aberta (depois de um toque), então é seguro ler aqui.
  const origem = typeof window === "undefined" ? "" : window.location.origin;
  const linkCompleto = `${origem}/m/${link}`;
  const linkCurto = linkCompleto.replace(/^https?:\/\//, "");
  const urlStory = (m: string, t: string) => `/m/${link}/story?mes=${m}&tema=${t}`;
  const imagem = urlStory(mes, tema);
  // Última arte já pronta: fica na tela enquanto a nova (outra cor/mês) carrega
  const [pronta, setPronta] = useState<string | null>(null);

  // Ao abrir a agenda: já prepara a arte do tema e do mês de costume
  useEffect(() => {
    const t = window.setTimeout(() => preCarregar(urlStory(mes, temaSalvo())), 1200);
    return () => window.clearTimeout(t);
    // só na primeira vez
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Com a janela aberta e a arte atual pronta: prepara as outras cores e o outro mês
  useEffect(() => {
    if (!aberto || pronta !== imagem) return;
    for (const t of ORDEM_TEMAS) preCarregar(urlStory(mes, t.id));
    for (const m of [mesAtual, somarMeses(mesAtual, 1)]) preCarregar(urlStory(m, tema));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aberto, pronta, imagem]);

  useEffect(() => {
    if (!aberto) return;
    const aoTeclar = (e: KeyboardEvent) => e.key === "Escape" && setAberto(false);
    window.addEventListener("keydown", aoTeclar);
    return () => window.removeEventListener("keydown", aoTeclar);
  }, [aberto]);

  function avisar(texto: string) {
    setRecado(texto);
    setTimeout(() => setRecado(null), 3000);
  }

  function escolherTema(id: string) {
    setTema(id);
    try {
      localStorage.setItem(CHAVE_TEMA, id);
    } catch {
      // sem localStorage: só vale agora
    }
  }

  // Story: baixa a imagem e abre o compartilhar do celular (Instagram aparece lá)
  async function postarStory() {
    setGerando(true);
    try {
      const r = await fetch(imagem);
      if (!r.ok) throw new Error("sem imagem");
      const arquivo = new File([await r.blob()], `agenda-${mes}.png`, { type: "image/png" });
      if (navigator.canShare?.({ files: [arquivo] })) {
        try {
          await navigator.share({ files: [arquivo] });
        } catch {
          // fechou a janela
        }
      } else {
        // Computador ou navegador sem essa função: baixa a imagem
        const a = document.createElement("a");
        a.href = URL.createObjectURL(arquivo);
        a.download = arquivo.name;
        a.click();
        URL.revokeObjectURL(a.href);
        avisar("Imagem baixada! Poste no story e cole o link.");
      }
    } catch {
      avisar("Não deu para gerar a imagem. Tente de novo.");
    } finally {
      setGerando(false);
    }
  }

  async function copiarLink() {
    try {
      await navigator.clipboard.writeText(linkCompleto);
      avisar("Link copiado! Cole na bio do Instagram.");
    } catch {
      avisar(linkCompleto);
    }
  }

  async function mandarWhatsApp() {
    const r = await compartilharTexto(mensagemAgenda(linkCompleto));
    if (r === "copiado") avisar("Mensagem copiada! Cole no WhatsApp.");
  }

  const meses = [mesAtual, somarMeses(mesAtual, 1)];

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setTema(temaSalvo());
          setAberto(true);
        }}
        className={
          destaque
            ? "flex w-full items-center justify-center gap-2 rounded-2xl bg-destaque px-5 py-4 text-base font-semibold text-sobre-destaque hover:bg-destaque-forte"
            : "flex w-full items-center justify-center gap-2 rounded-2xl border border-destaque/50 px-4 py-3 text-sm font-semibold text-destaque hover:bg-destaque/10"
        }
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="h-5 w-5">
          <path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1Z" />
          <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />
        </svg>
        Divulgar minha agenda
      </button>

      {aberto && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70" onClick={() => setAberto(false)} data-sem-arrasto>
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Divulgar minha agenda"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-3xl border-t border-borda bg-cartao px-5 pb-[calc(env(safe-area-inset-bottom)+1.25rem)] pt-3"
          >
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-borda" aria-hidden="true" />
            <p className="text-xl font-bold">Divulgar minha agenda</p>
            <p className="mt-1 text-sm text-suave">A arte do mês já sai pronta e o link mostra sempre a agenda atualizada.</p>

            {/* Prévia do story */}
            <div className="mt-4 flex gap-4">
              <div className="relative aspect-[9/16] w-[42%] shrink-0 overflow-hidden rounded-xl border border-borda bg-fundo">
                {/* Arte anterior (fica até a nova chegar) */}
                {pronta && pronta !== imagem && (
                  // eslint-disable-next-line @next/next/no-img-element -- imagem gerada na hora
                  <img src={pronta} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover" />
                )}
                {/* eslint-disable-next-line @next/next/no-img-element -- imagem gerada na hora (muda com tema e mês) */}
                <img
                  key={imagem}
                  src={imagem}
                  alt={`Prévia do story da agenda de ${nomeDoMes(mes)}`}
                  onLoad={() => setPronta(imagem)}
                  className={`absolute inset-0 h-full w-full object-cover motion-safe:transition-opacity motion-safe:duration-200 ${
                    pronta === imagem ? "opacity-100" : "opacity-0"
                  }`}
                />
                {pronta !== imagem && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-fundo/40" aria-live="polite">
                    <span className="h-7 w-7 animate-spin rounded-full border-2 border-destaque/30 border-t-destaque" aria-hidden="true" />
                    <span className="text-xs text-suave">Montando a arte…</span>
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">Mês</p>
                <div className="mt-2 flex flex-col gap-2">
                  {meses.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMes(m)}
                      aria-pressed={mes === m}
                      className={`rounded-xl border px-3 py-2 text-left text-sm first-letter:uppercase ${
                        mes === m ? "border-destaque bg-destaque/15 font-semibold" : "border-borda text-suave"
                      }`}
                    >
                      {nomeDoMes(m).split(" ")[0]}
                    </button>
                  ))}
                </div>
                <p className="mt-4 text-sm font-medium">Cor do fundo</p>
                <div className="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-label="Cor do fundo">
                  {ORDEM_TEMAS.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      role="radio"
                      aria-checked={tema === t.id}
                      aria-label={t.nome}
                      title={t.nome}
                      onClick={() => escolherTema(t.id)}
                      style={{ backgroundImage: t.amostra }}
                      className={`h-9 w-9 rounded-full border-2 ${tema === t.id ? "border-destaque ring-2 ring-destaque/40" : "border-borda"}`}
                    />
                  ))}
                </div>
                <p className="mt-1 text-xs text-suave">{ORDEM_TEMAS.find((t) => t.id === tema)?.nome}</p>
              </div>
            </div>

            <div className="mt-5 space-y-2">
              <button
                type="button"
                onClick={postarStory}
                disabled={gerando}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-destaque px-4 py-3 font-semibold text-sobre-destaque hover:bg-destaque-forte disabled:opacity-60"
              >
                {gerando ? "Preparando…" : "Postar no story"}
              </button>
              <button
                type="button"
                onClick={copiarLink}
                className="flex w-full items-center justify-between gap-3 rounded-xl border border-borda px-4 py-3 text-left hover:border-suave"
              >
                <span className="min-w-0">
                  <span className="block font-semibold">Copiar link pra bio</span>
                  <span className="block truncate text-xs text-suave">{linkCurto}</span>
                </span>
                <span className="shrink-0 text-sm text-destaque">Copiar</span>
              </button>
              <button
                type="button"
                onClick={mandarWhatsApp}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-borda px-4 py-3 font-semibold hover:border-suave"
              >
                Mandar no WhatsApp
              </button>
            </div>

            {recado && (
              <p role="status" className="mt-3 rounded-xl bg-livre/15 px-3 py-2 text-center text-sm font-medium text-livre">
                {recado}
              </p>
            )}

            <p className="mt-4 text-xs leading-relaxed text-suave">
              No story, use a figurinha de <strong>link</strong> do Instagram e cole o link — ou deixe ele na bio. Quem abrir
              vê só os horários ocupados: nunca o nome do show, o local ou o cachê.
            </p>
            <button
              type="button"
              onClick={() => setAberto(false)}
              className="mt-4 w-full rounded-xl px-4 py-3 text-sm text-suave hover:text-texto"
            >
              Fechar
            </button>
          </div>
        </div>
      )}
    </>
  );
}
