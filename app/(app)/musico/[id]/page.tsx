import { notFound } from "next/navigation";
import { Avatar } from "@/components/Avatar";
import { BotaoVoltar } from "@/components/BotaoVoltar";
import { IconeInstagram } from "@/components/IconeInstagram";
import { SeloMusico } from "@/components/SeloMusico";
import { disponibilidadeDias, obterMeuPerfil, obterPerfilPublico, registrarMetricaDepois } from "@/lib/dados";
import { dataCurta, descreverAtualizacao, diaEMes, ehDataValida, hojeSP, somarDias } from "@/lib/datas";
import { nomePlataforma } from "@/lib/experiencia";
import { IconeWhatsApp } from "../../buscar/CartaoMusico";

const SEMANA = ["D", "S", "T", "Q", "Q", "S", "S"];
const DIAS_MOSTRADOS = 28;

// PERFIL DE OUTRO MÚSICO — /musico/<id>?data=...&instrumento=...&cidade=...
export default async function PerfilMusico({ params, searchParams }: PageProps<"/musico/[id]">) {
  const { id } = await params;
  const filtros = await searchParams;
  const texto = (chave: string) =>
    typeof filtros[chave] === "string" ? (filtros[chave] as string).slice(0, 60) : "";

  const hoje = hojeSP();
  const fim = somarDias(hoje, DIAS_MOSTRADOS - 1);
  // Tudo ao mesmo tempo (uma ida ao banco em vez de duas seguidas)
  const [musico, eu, situacao] = await Promise.all([
    obterPerfilPublico(id),
    obterMeuPerfil(),
    disponibilidadeDias(id, hoje, fim),
  ]);
  if (!musico) notFound();
  const ehVoce = musico.id === eu.id;

  if (!ehVoce) await registrarMetricaDepois("ver_perfil", { perfil: id });

  const dataBuscada = ehDataValida(texto("data")) ? texto("data") : null;
  const atualizacao = descreverAtualizacao(musico.agenda_atualizada_em);

  // Leva os filtros da busca para a mensagem do WhatsApp
  const contexto = new URLSearchParams();
  for (const chave of ["data", "inicio", "fim", "instrumento", "cidade"])
    if (texto(chave)) contexto.set(chave, texto(chave));
  const sufixo = contexto.size ? `?${contexto}` : "";

  // Grade: começa no domingo desta semana e vai até cobrir 28 dias
  const inicioGrade = somarDias(hoje, -new Date(`${hoje}T12:00:00Z`).getUTCDay());
  const casas: string[] = [];
  for (let d = inicioGrade; d <= fim || casas.length % 7 !== 0; d = somarDias(d, 1)) casas.push(d);

  return (
    <>
      <BotaoVoltar reserva="/buscar">← Voltar</BotaoVoltar>

      <div className="mt-6 flex items-center gap-4">
        <Avatar nome={musico.nome} fotoUrl={musico.foto_url} tamanho={72} />
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-bold">{musico.nome}</h1>
          <p className="text-suave">{musico.instrumento_nomes.join(" · ")}</p>
        </div>
      </div>
      <SeloMusico trabalhos={musico.trabalhos_confirmados} tocaDesde={musico.toca_desde} className="mt-4" />

      <dl className="mt-6 divide-y divide-borda rounded-2xl border border-borda bg-cartao">
        <div className="flex justify-between gap-4 px-5 py-4">
          <dt className="text-suave">Cidade</dt>
          <dd className="font-medium">{musico.cidade_nome ?? "—"}</dd>
        </div>
        <div className="flex justify-between gap-4 px-5 py-4">
          <dt className="text-suave">Topa ir até</dt>
          <dd className="font-medium">{musico.raio_km} km</dd>
        </div>
      </dl>

      {/* Vídeos tocando: a melhor prova de que o músico manda bem */}
      {musico.videos.length > 0 && (
        <section className="mt-3 rounded-2xl border border-borda bg-cartao">
          <h2 className="px-5 pt-4 text-sm text-suave">Vídeos tocando</h2>
          <ul className="divide-y divide-borda">
            {musico.videos.map((link, i) => (
              <li key={link}>
                <a
                  href={link}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-fundo/40"
                >
                  <span className="flex items-center gap-3">
                    <span aria-hidden="true" className="flex h-8 w-8 items-center justify-center rounded-full bg-destaque/15 text-destaque">
                      ▶
                    </span>
                    <span className="font-medium">
                      Vídeo {i + 1} <span className="font-normal text-suave">· {nomePlataforma(link)}</span>
                    </span>
                  </span>
                  <span aria-hidden="true" className="text-xl text-suave">
                    ↗
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Instagram: para ver o músico tocando antes de chamar */}
      {musico.instagram && (
        <a
          href={`/insta/${musico.id}`}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 flex items-center justify-between gap-3 rounded-2xl border border-borda bg-cartao px-5 py-4 hover:border-suave"
        >
          <span className="flex items-center gap-3">
            <IconeInstagram className="h-6.5 w-6.5 text-destaque" />
            <span>
              <span className="block font-medium">Ver no Instagram</span>
              <span className="block text-sm text-suave">@{musico.instagram}</span>
            </span>
          </span>
          <span aria-hidden="true" className="text-xl text-suave">
            ↗
          </span>
        </a>
      )}

      {/* Disponibilidade dos próximos 28 dias: só livre/ocupado */}
      <section className="mt-6 rounded-2xl border border-borda bg-cartao p-4">
        <h2 className="font-semibold">Próximas 4 semanas</h2>
        <p className="mt-1 flex items-center gap-2 text-xs text-suave">
          <span
            aria-hidden="true"
            className={`h-2 w-2 rounded-full ${atualizacao.recente ? "bg-livre" : "bg-borda"}`}
          />
          {atualizacao.texto}
        </p>

        <div className="mt-3 grid grid-cols-7 gap-1 text-center" role="list">
          {SEMANA.map((letra, i) => (
            <span key={i} aria-hidden="true" className="pb-1 text-xs text-suave">
              {letra}
            </span>
          ))}
          {casas.map((dia) => {
            const fora = dia < hoje || dia > fim;
            const estado = situacao.get(dia); // "ocupado" | "parcial" | undefined (livre)
            const buscado = dia === dataBuscada;
            const descricao =
              estado === "ocupado" ? "ocupado" : estado === "parcial" ? "livre em parte do dia" : "livre";
            return (
              <span
                key={dia}
                role="listitem"
                aria-label={fora ? undefined : `${diaEMes(dia)}: ${descricao}`}
                className={`flex aspect-square items-center justify-center rounded-lg text-sm ${
                  fora
                    ? "opacity-25"
                    : estado === "ocupado"
                      ? "bg-borda text-suave line-through"
                      : estado === "parcial"
                        ? "border border-dashed border-destaque/70 text-destaque"
                        : "border border-livre/50 text-livre"
                } ${buscado ? "ring-2 ring-destaque ring-offset-2 ring-offset-cartao" : ""}`}
              >
                {Number(dia.slice(8))}
              </span>
            );
          })}
        </div>

        <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-suave" aria-label="Legenda">
          <li className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded border border-livre/50" aria-hidden="true" /> Livre
          </li>
          <li className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded border border-dashed border-destaque/70" aria-hidden="true" /> Parte
            do dia
          </li>
          <li className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded bg-borda" aria-hidden="true" /> Ocupado
          </li>
          {dataBuscada && (
            <li className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded ring-2 ring-destaque" aria-hidden="true" /> {dataCurta(dataBuscada)}
            </li>
          )}
        </ul>
      </section>

      {ehVoce ? (
        <p className="mt-6 rounded-2xl border border-dashed border-borda p-4 text-center text-sm text-suave">
          Este é o seu perfil, do jeito que os outros músicos veem.
        </p>
      ) : (
        <a
          href={`/chamar/${musico.id}${sufixo}`}
          className="mt-6 flex items-center justify-center gap-2 rounded-2xl bg-destaque px-5 py-4 text-base font-semibold text-sobre-destaque hover:bg-destaque-forte"
        >
          <IconeWhatsApp />
          Chamar no WhatsApp
        </a>
      )}
    </>
  );
}
