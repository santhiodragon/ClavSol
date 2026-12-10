import Link from "next/link";
import { Avatar } from "@/components/Avatar";
import { SeloMusico } from "@/components/SeloMusico";
import { descreverAtualizacao } from "@/lib/datas";
import type { MusicoDisponivel } from "@/lib/tipos";

// Um músico livre na lista de resultados
export function CartaoMusico({
  musico,
  contexto,
}: {
  musico: MusicoDisponivel;
  contexto: string; // "?data=...&instrumento=...&cidade=..." para levar adiante
}) {
  const atualizacao = descreverAtualizacao(musico.agenda_atualizada_em);

  return (
    <article className="rounded-2xl border border-borda bg-cartao p-4">
      <Link href={`/musico/${musico.id}${contexto}`} className="flex items-center gap-4">
        <Avatar nome={musico.nome} fotoUrl={musico.foto_url} />
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-lg font-semibold">{musico.nome}</h3>
          <p className="truncate text-sm text-suave">{musico.instrumentos.join(" · ")}</p>
          <p className="mt-0.5 text-sm text-suave">
            {musico.cidade} · {musico.distancia_km === 0 ? "mesma cidade" : `${musico.distancia_km} km`}
          </p>
          <SeloMusico trabalhos={musico.trabalhos_confirmados} tocaDesde={musico.toca_desde} compacto className="mt-2" />
        </div>
        <span aria-hidden="true" className="text-2xl text-suave">
          ›
        </span>
      </Link>

      <p className="mt-3 flex items-center gap-2 text-xs text-suave">
        <span
          aria-hidden="true"
          className={`h-2 w-2 rounded-full ${atualizacao.recente ? "bg-livre" : "bg-borda"}`}
        />
        {atualizacao.texto}
        {!atualizacao.recente && " · confirme se está livre"}
      </p>

      <a
        href={`/chamar/${musico.id}${contexto}`}
        className="mt-3 flex items-center justify-center gap-2 rounded-xl bg-destaque px-4 py-3 text-sm font-semibold text-sobre-destaque hover:bg-destaque-forte"
      >
        <IconeWhatsApp />
        Chamar no WhatsApp
      </a>
    </article>
  );
}

export function IconeWhatsApp() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21h.01c5.46 0 9.91-4.45 9.91-9.91C21.96 6.45 17.5 2 12.04 2Zm0 18.15h-.01a8.2 8.2 0 0 1-4.19-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.23 8.23 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.25-8.24 2.2 0 4.27.86 5.83 2.42a8.18 8.18 0 0 1 2.41 5.83c0 4.55-3.7 8.24-8.24 8.24Zm4.52-6.16c-.25-.12-1.47-.72-1.7-.81-.23-.08-.39-.12-.56.13-.16.25-.64.81-.79.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-1.99-1.23a7.45 7.45 0 0 1-1.38-1.72c-.14-.25-.02-.38.11-.5.11-.11.25-.29.37-.43.13-.15.17-.25.25-.42.08-.16.04-.31-.02-.43-.06-.13-.56-1.35-.77-1.85-.2-.48-.41-.42-.56-.43h-.48c-.17 0-.43.06-.66.31-.23.25-.87.85-.87 2.07 0 1.22.89 2.4 1.01 2.56.13.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.14-1.18-.06-.1-.22-.16-.47-.29Z" />
    </svg>
  );
}
