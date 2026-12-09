import Link from "next/link";
import { dataCurta, formatarHora } from "@/lib/datas";
import { formatarReais } from "@/lib/dinheiro";
import type { Evento } from "@/lib/tipos";

// Um show na lista (toque para editar)
export function CartaoEvento({
  evento,
  nomeCidade,
  mostrarData = false,
}: {
  evento: Evento;
  nomeCidade?: string | null;
  mostrarData?: boolean;
}) {
  const inicio = formatarHora(evento.hora_inicio);
  const fim = formatarHora(evento.hora_fim);
  const horario = inicio ? (fim ? `${inicio}–${fim}` : inicio) : null;
  const lugar = [evento.local, nomeCidade].filter(Boolean).join(" · ");
  const cancelado = evento.status === "cancelado";

  return (
    <Link
      href={`/agenda/evento/${evento.id}`}
      className={`flex gap-4 rounded-2xl border border-borda bg-cartao p-4 hover:border-suave ${
        cancelado ? "opacity-60" : ""
      }`}
    >
      <div className="w-[4.75rem] shrink-0 whitespace-nowrap text-sm">
        {mostrarData && <p className="font-semibold text-destaque">{dataCurta(evento.data)}</p>}
        <p className={mostrarData ? "text-suave" : "font-semibold text-destaque"}>{horario ?? "—"}</p>
      </div>
      <div className="min-w-0 flex-1">
        <p className={`truncate font-semibold ${cancelado ? "line-through" : ""}`}>{evento.titulo}</p>
        {lugar && <p className="truncate text-sm text-suave">{lugar}</p>}
        <div className="mt-1 flex flex-wrap gap-2 text-xs">
          {evento.status === "pendente" && (
            <span className="rounded-full border border-destaque px-2 py-0.5 text-destaque">Pendente</span>
          )}
          {cancelado && <span className="rounded-full bg-borda px-2 py-0.5">Cancelado</span>}
          {evento.cache_centavos !== null && (
            <span className="rounded-full bg-borda px-2 py-0.5">{formatarReais(evento.cache_centavos)}</span>
          )}
        </div>
      </div>
    </Link>
  );
}
