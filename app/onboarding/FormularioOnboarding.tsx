"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { IconeInstrumento } from "@/components/IconeInstrumento";
import { ANO_MINIMO, MAX_VIDEOS, anoAtualSP, normalizarVideo } from "@/lib/experiencia";
import { normalizarInstagram } from "@/lib/instagram";
import type { Cidade, Instrumento, MeuPerfil } from "@/lib/tipos";
import { mascararWhatsApp, normalizarWhatsApp } from "@/lib/whatsapp";
import { salvarOnboarding, type EstadoFormulario } from "./actions";

type Props = {
  perfil: MeuPerfil;
  cidades: Cidade[];
  instrumentos: Instrumento[];
  editando: boolean;
};

const TOTAL_PASSOS = 3;
const MAX_INSTRUMENTOS = 5;

// Ano em que começou a tocar: 4 dígitos, entre 1940 e o ano atual
function anoValido(texto: string) {
  const ano = Number(texto);
  return Number.isInteger(ano) && ano >= ANO_MINIMO && ano <= anoAtualSP();
}

export function FormularioOnboarding({ perfil, cidades, instrumentos, editando }: Props) {
  const [estado, acao, salvando] = useActionState<EstadoFormulario, FormData>(salvarOnboarding, {
    erro: null,
  });

  // Campos do formulário (começam com o que já está salvo no perfil)
  const [passo, setPasso] = useState(0);
  const [selecionados, setSelecionados] = useState<number[]>(perfil.instrumento_ids);
  const [cidadeId, setCidadeId] = useState(perfil.cidade_id ? String(perfil.cidade_id) : "");
  const [raio, setRaio] = useState(perfil.raio_km);
  const [nome, setNome] = useState(perfil.nome);
  const [tocaDesde, setTocaDesde] = useState(perfil.toca_desde ? String(perfil.toca_desde) : "");
  const [videos, setVideos] = useState<string[]>(
    Array.from({ length: MAX_VIDEOS }, (_, i) => perfil.videos[i] ?? ""),
  );
  const [instagram, setInstagram] = useState(perfil.instagram ? `@${perfil.instagram}` : "");
  const [whatsapp, setWhatsapp] = useState(
    perfil.whatsapp ? mascararWhatsApp(perfil.whatsapp.slice(2)) : "",
  );
  const [aceite, setAceite] = useState(Boolean(perfil.aceitou_termos_em));
  const [aviso, setAviso] = useState<string | null>(null);

  function alternarInstrumento(id: number) {
    if (selecionados.includes(id)) {
      setSelecionados(selecionados.filter((x) => x !== id));
      setAviso(null);
      return;
    }
    if (selecionados.length >= MAX_INSTRUMENTOS) {
      setAviso(`Escolha no máximo ${MAX_INSTRUMENTOS} instrumentos.`);
      return;
    }
    setSelecionados([...selecionados, id]);
    setAviso(null);
  }

  // Confere o passo atual antes de avançar
  function avancar() {
    if (passo === 0 && selecionados.length === 0) {
      return setAviso("Escolha pelo menos 1 instrumento.");
    }
    if (passo === 0 && tocaDesde && !anoValido(tocaDesde)) {
      return setAviso(`Ano em que começou a tocar: entre ${ANO_MINIMO} e ${anoAtualSP()}.`);
    }
    if (passo === 1 && !cidadeId) {
      return setAviso("Escolha sua cidade.");
    }
    setAviso(null);
    setPasso((p) => Math.min(p + 1, TOTAL_PASSOS - 1));
  }

  // Última checagem no navegador (o servidor confere tudo de novo)
  function aoEnviar(evento: React.FormEvent<HTMLFormElement>) {
    if (nome.trim().length < 2) {
      evento.preventDefault();
      return setAviso("Digite seu nome artístico ou como te chamam.");
    }
    if (!normalizarWhatsApp(whatsapp)) {
      evento.preventDefault();
      return setAviso("WhatsApp inválido. Use DDD + número, ex.: (11) 98765-4321.");
    }
    if (videos.some((v) => normalizarVideo(v) === null)) {
      evento.preventDefault();
      return setAviso("Algum link de vídeo não é aceito. Use YouTube, Instagram, TikTok, Facebook, Vimeo, Spotify, SoundCloud ou Google Drive.");
    }
    if (normalizarInstagram(instagram) === null) {
      evento.preventDefault();
      return setAviso("Instagram inválido. Use só o @ (ex.: @seunome) ou cole o link do perfil.");
    }
    if (!aceite) {
      evento.preventDefault();
      return setAviso("Para continuar, aceite os Termos e a Política de Privacidade.");
    }
    setAviso(null);
  }

  const mensagemErro = aviso ?? estado.erro;

  return (
    <form action={acao} onSubmit={aoEnviar} noValidate>
      {/* Progresso */}
      <div className="flex items-center justify-between text-sm text-suave">
        <span>{editando ? "Editar perfil" : "Criar perfil"}</span>
        <span aria-live="polite">
          Passo {passo + 1} de {TOTAL_PASSOS}
        </span>
      </div>
      <div className="mt-3 flex gap-2" aria-hidden="true">
        {Array.from({ length: TOTAL_PASSOS }, (_, i) => (
          <div
            key={i}
            className={`h-1.5 flex-1 rounded-full ${i <= passo ? "bg-destaque" : "bg-borda"}`}
          />
        ))}
      </div>

      {/* Valores enviados ao servidor (os passos escondidos também contam) */}
      {selecionados.map((id) => (
        <input key={id} type="hidden" name="instrumentos" value={id} />
      ))}

      {/* PASSO 1 — Instrumentos */}
      <fieldset className={passo === 0 ? "mt-8" : "hidden"}>
        <legend className="text-3xl font-bold">O que você toca?</legend>
        <p className="mt-2 text-suave">Escolha até 5. É por isso que vão te achar.</p>
        <div className="mt-6 grid grid-cols-3 gap-2.5">
          {instrumentos.map((instrumento) => {
            const ativo = selecionados.includes(instrumento.id);
            return (
              <button
                key={instrumento.id}
                type="button"
                aria-pressed={ativo}
                onClick={() => alternarInstrumento(instrumento.id)}
                className={`flex flex-col items-center justify-center gap-2 rounded-2xl border px-1 pb-3 pt-4 text-center text-sm transition ${
                  ativo
                    ? "border-destaque bg-destaque/10 font-semibold text-destaque"
                    : "border-borda bg-cartao text-texto hover:border-suave"
                }`}
              >
                <IconeInstrumento nome={instrumento.nome} className="h-12 w-12" />
                <span className="leading-tight">{instrumento.nome}</span>
              </button>
            );
          })}
        </div>

        <label htmlFor="toca_desde" className="mt-8 block text-sm font-medium">
          Toca desde que ano? <span className="font-normal text-suave">(opcional)</span>
        </label>
        <input
          id="toca_desde"
          name="toca_desde"
          type="number"
          inputMode="numeric"
          min={ANO_MINIMO}
          max={anoAtualSP()}
          placeholder={`ex.: ${anoAtualSP() - 10}`}
          value={tocaDesde}
          onChange={(e) => {
            setTocaDesde(e.target.value.slice(0, 4));
            setAviso(null);
          }}
          className="mt-2 w-full rounded-xl border border-borda bg-cartao px-4 py-3.5 text-base"
        />
        <p className="mt-2 text-sm text-suave">Aparece como &quot;Toca há X anos&quot; no seu perfil.</p>
      </fieldset>

      {/* PASSO 2 — Cidade e distância */}
      <fieldset className={passo === 1 ? "mt-8" : "hidden"}>
        <legend className="text-3xl font-bold">Onde você toca?</legend>
        <p className="mt-2 text-suave">A busca usa isso para mostrar quem está perto.</p>

        <label htmlFor="cidade_id" className="mt-6 block text-sm font-medium">
          Sua cidade
        </label>
        <select
          id="cidade_id"
          name="cidade_id"
          value={cidadeId}
          onChange={(e) => {
            setCidadeId(e.target.value);
            setAviso(null);
          }}
          className="mt-2 w-full rounded-xl border border-borda bg-cartao px-4 py-3.5 text-base"
        >
          <option value="">Escolha…</option>
          {cidades.map((cidade) => (
            <option key={cidade.id} value={cidade.id}>
              {cidade.nome} - {cidade.uf}
            </option>
          ))}
        </select>

        <label htmlFor="raio_km" className="mt-8 flex items-baseline justify-between text-sm font-medium">
          <span>Até onde você topa ir para tocar?</span>
          <span className="text-lg font-bold text-destaque">{raio} km</span>
        </label>
        <input
          id="raio_km"
          name="raio_km"
          type="range"
          min={5}
          max={150}
          step={5}
          value={raio}
          onChange={(e) => setRaio(Number(e.target.value))}
          className="mt-3 w-full accent-destaque"
        />
        <div className="mt-1 flex justify-between text-xs text-suave">
          <span>5 km</span>
          <span>150 km</span>
        </div>
      </fieldset>

      {/* PASSO 3 — Nome, WhatsApp e consentimento */}
      <fieldset className={passo === 2 ? "mt-8" : "hidden"}>
        <legend className="text-3xl font-bold">Como te acham?</legend>

        <label htmlFor="nome" className="mt-6 block text-sm font-medium">
          Nome artístico ou como te chamam
        </label>
        <input
          id="nome"
          name="nome"
          type="text"
          autoComplete="name"
          maxLength={80}
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          className="mt-2 w-full rounded-xl border border-borda bg-cartao px-4 py-3.5 text-base"
        />

        <label htmlFor="whatsapp" className="mt-6 block text-sm font-medium">
          WhatsApp
        </label>
        <input
          id="whatsapp"
          name="whatsapp"
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          placeholder="(11) 98765-4321"
          value={whatsapp}
          onChange={(e) => setWhatsapp(mascararWhatsApp(e.target.value))}
          className="mt-2 w-full rounded-xl border border-borda bg-cartao px-4 py-3.5 text-base"
        />
        <p className="mt-2 text-sm text-suave">
          Só músicos logados veem seu WhatsApp. Os detalhes dos seus shows nunca aparecem para
          ninguém, só se você está livre ou ocupado.
        </p>

        <label htmlFor="instagram" className="mt-6 block text-sm font-medium">
          Instagram <span className="font-normal text-suave">(opcional)</span>
        </label>
        <input
          id="instagram"
          name="instagram"
          type="text"
          inputMode="url"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          placeholder="@seunome"
          maxLength={120}
          value={instagram}
          onChange={(e) => setInstagram(e.target.value)}
          className="mt-2 w-full rounded-xl border border-borda bg-cartao px-4 py-3.5 text-base"
        />
        <p className="mt-2 text-sm text-suave">
          Quem te encontrar pode abrir seu Instagram e ver você tocando. Pode colar o link do perfil.
        </p>

        <fieldset className="mt-6">
          <legend className="text-sm font-medium">
            Vídeos tocando <span className="font-normal text-suave">(opcional, até {MAX_VIDEOS})</span>
          </legend>
          <div className="mt-2 space-y-2">
            {videos.map((valor, i) => (
              <input
                key={i}
                name="videos"
                type="url"
                inputMode="url"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                aria-label={`Link do vídeo ${i + 1}`}
                placeholder={i === 0 ? "Cole o link (YouTube, Instagram, TikTok…)" : `Link do vídeo ${i + 1}`}
                maxLength={300}
                value={valor}
                onChange={(e) => {
                  const novos = [...videos];
                  novos[i] = e.target.value;
                  setVideos(novos);
                  setAviso(null);
                }}
                className="w-full rounded-xl border border-borda bg-cartao px-4 py-3.5 text-base"
              />
            ))}
          </div>
          <p className="mt-2 text-sm text-suave">
            É a melhor prova de que você manda bem: quem for te chamar assiste antes.
          </p>
        </fieldset>

        <label className="mt-6 flex items-start gap-3 text-sm">
          <input
            type="checkbox"
            name="aceite"
            value="sim"
            checked={aceite}
            onChange={(e) => setAceite(e.target.checked)}
            className="mt-0.5 h-5 w-5 shrink-0 accent-destaque"
          />
          <span>
            Li e aceito os{" "}
            <Link href="/privacidade" target="_blank" className="underline underline-offset-2">
              Termos e a Política de Privacidade
            </Link>
            .
          </span>
        </label>
      </fieldset>

      {/* Mensagens de erro */}
      {mensagemErro && (
        <p role="alert" className="mt-6 rounded-xl border border-perigo/40 bg-perigo/10 p-3 text-sm text-perigo">
          {mensagemErro}
        </p>
      )}

      {/* Botões */}
      <div className="mt-8 flex gap-3">
        {passo > 0 && (
          <button
            type="button"
            onClick={() => {
              setAviso(null);
              setPasso((p) => p - 1);
            }}
            className="rounded-2xl border border-borda px-5 py-4 text-base font-medium"
          >
            Voltar
          </button>
        )}
        {/* "key" diferente evita que o clique em Continuar vire um envio do formulário */}
        {passo < TOTAL_PASSOS - 1 ? (
          <button
            key="continuar"
            type="button"
            onClick={avancar}
            className="flex-1 rounded-2xl bg-destaque px-5 py-4 text-base font-semibold text-sobre-destaque hover:bg-destaque-forte"
          >
            Continuar
          </button>
        ) : (
          <button
            key="concluir"
            type="submit"
            disabled={salvando}
            className="flex-1 rounded-2xl bg-destaque px-5 py-4 text-base font-semibold text-sobre-destaque hover:bg-destaque-forte disabled:opacity-60"
          >
            {salvando ? "Salvando…" : editando ? "Salvar alterações" : "Concluir"}
          </button>
        )}
      </div>

      {editando && (
        <Link href="/perfil" className="mt-6 block text-center text-sm text-suave underline underline-offset-2">
          Cancelar
        </Link>
      )}
    </form>
  );
}
