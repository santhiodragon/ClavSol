import Link from "next/link";
import { diaEMes, gradeDoMes, nomeDoMes, somarDias, somarMeses } from "@/lib/datas";
import type { Bloqueio, Evento } from "@/lib/tipos";

type Props = {
  mes: string; // "2026-12"
  hoje: string; // "2026-12-08"
  diaSelecionado: string | null;
  eventos: Evento[];
  bloqueios: Bloqueio[];
  aoEscolherDia: (dia: string) => void;
};

type SituacaoDia = { confirmados: number; pendentes: number; bloqueado: boolean };

const SEMANA = ["D", "S", "T", "Q", "Q", "S", "S"];
const SEMANA_EXTENSO = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];

// Calendário do mês. Tocar num dia abre os detalhes abaixo na hora.
export function Calendario({ mes, hoje, diaSelecionado, eventos, bloqueios, aoEscolherDia }: Props) {
  const situacao = montarSituacao(eventos, bloqueios);
  const anterior = somarMeses(mes, -1);
  const proximo = somarMeses(mes, 1);

  return (
    <section aria-label="Calendário" className="rounded-2xl border border-borda bg-cartao p-4">
      <div className="flex items-center justify-between">
        <Link
          href={`/agenda?mes=${anterior}`}
          scroll={false}
          prefetch={true} // já carrega o mês vizinho em segundo plano: troca instantânea
          aria-label="Mês anterior"
          className="flex h-11 w-11 items-center justify-center rounded-full text-2xl hover:bg-borda"
        >
          ‹
        </Link>
        <h2 className="text-lg font-semibold first-letter:uppercase">{nomeDoMes(mes)}</h2>
        <Link
          href={`/agenda?mes=${proximo}`}
          scroll={false}
          prefetch={true}
          aria-label="Próximo mês"
          className="flex h-11 w-11 items-center justify-center rounded-full text-2xl hover:bg-borda"
        >
          ›
        </Link>
      </div>

      <table className="mt-3 w-full table-fixed border-separate border-spacing-1">
        <thead>
          <tr>
            {SEMANA.map((letra, i) => (
              <th key={i} scope="col" abbr={SEMANA_EXTENSO[i]} className="pb-1 text-xs font-medium text-suave">
                {letra}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {gradeDoMes(mes).map((semana, i) => (
            <tr key={i}>
              {semana.map((dia, j) => (
                <td key={j} className="p-0">
                  {dia && (
                    <Dia
                      dia={dia}
                      mes={mes}
                      hoje={hoje}
                      selecionado={dia === diaSelecionado}
                      situacao={situacao.get(dia)}
                      aoEscolher={aoEscolherDia}
                    />
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-suave" aria-label="Legenda">
        <li className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded bg-destaque" aria-hidden="true" /> Show
        </li>
        <li className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded border-2 border-destaque" aria-hidden="true" /> Pendente
        </li>
        <li className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded bg-borda" aria-hidden="true" /> Bloqueado
        </li>
      </ul>
    </section>
  );
}

function Dia({
  dia,
  mes,
  hoje,
  selecionado,
  situacao,
  aoEscolher,
}: {
  aoEscolher: (dia: string) => void;
  dia: string;
  mes: string;
  hoje: string;
  selecionado: boolean;
  situacao?: SituacaoDia;
}) {
  const confirmados = situacao?.confirmados ?? 0;
  const pendentes = situacao?.pendentes ?? 0;
  const bloqueado = situacao?.bloqueado ?? false;
  const passado = dia < hoje;
  const ehHoje = dia === hoje;

  let estilo = "bg-fundo/40 hover:bg-borda";
  let descricao = "livre";
  if (confirmados > 0) {
    estilo = "bg-destaque font-semibold text-sobre-destaque";
    descricao = confirmados === 1 ? "1 show" : `${confirmados} shows`;
  } else if (pendentes > 0) {
    estilo = "border-2 border-destaque font-semibold text-destaque";
    descricao = pendentes === 1 ? "1 show pendente" : `${pendentes} shows pendentes`;
  } else if (bloqueado) {
    estilo = "bg-borda text-suave line-through";
    descricao = "bloqueado";
  }

  return (
    <Link
      href={`/agenda?mes=${mes}&dia=${dia}`}
      scroll={false}
      prefetch={false}
      onClick={(e) => {
        // Toque normal: troca o dia na hora, sem ir ao servidor.
        // (Ctrl/Cmd+clique continua abrindo em outra aba.)
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        aoEscolher(dia);
      }}
      aria-label={`${diaEMes(dia)}${ehHoje ? " (hoje)" : ""}: ${descricao}`}
      aria-current={selecionado ? "date" : undefined}
      className={`relative flex aspect-square items-center justify-center rounded-xl text-sm transition ${estilo} ${
        passado && !selecionado ? "opacity-45" : ""
      } ${selecionado ? "ring-2 ring-texto ring-offset-2 ring-offset-cartao" : ""}`}
    >
      {Number(dia.slice(8))}
      {ehHoje && (
        <span
          aria-hidden="true"
          className={`absolute bottom-1.5 h-1 w-1 rounded-full ${confirmados > 0 ? "bg-sobre-destaque" : "bg-destaque"}`}
        />
      )}
    </Link>
  );
}

// Junta eventos e bloqueios numa "situação" por dia
function montarSituacao(eventos: Evento[], bloqueios: Bloqueio[]) {
  const mapa = new Map<string, SituacaoDia>();
  const pegar = (dia: string) => {
    let s = mapa.get(dia);
    if (!s) {
      s = { confirmados: 0, pendentes: 0, bloqueado: false };
      mapa.set(dia, s);
    }
    return s;
  };

  for (const evento of eventos) {
    if (evento.status === "confirmado") pegar(evento.data).confirmados++;
    if (evento.status === "pendente") pegar(evento.data).pendentes++;
  }
  for (const bloqueio of bloqueios) {
    for (let dia = bloqueio.data_inicio; dia <= bloqueio.data_fim; dia = somarDias(dia, 1)) {
      pegar(dia).bloqueado = true;
    }
  }
  return mapa;
}
