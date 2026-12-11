import { notFound } from "next/navigation";
import { Avatar } from "@/components/Avatar";
import { BotaoVoltar } from "@/components/BotaoVoltar";
import { IconeInstagram } from "@/components/IconeInstagram";
import { ListaVideos } from "@/components/ListaVideos";
import { SeloMusico } from "@/components/SeloMusico";
import { AgendaPublica } from "@/components/AgendaPublica";
import { montarDias } from "@/lib/agendaPublica";
import { agendaDoMusico, obterMeuPerfil, obterPerfilPublico, registrarMetricaDepois } from "@/lib/dados";
import { descreverAtualizacao, ehDataValida, ehMesValido, hojeSP, primeiroDia, somarMeses, ultimoDia } from "@/lib/datas";
import { IconeWhatsApp } from "../../buscar/CartaoMusico";

const MESES_A_FRENTE = 5; // dá para ver a agenda até 5 meses para a frente

// PERFIL DE OUTRO MÚSICO — /musico/<id>?data=...&instrumento=...&cidade=...
export default async function PerfilMusico({ params, searchParams }: PageProps<"/musico/[id]">) {
  const { id } = await params;
  const filtros = await searchParams;
  const texto = (chave: string) =>
    typeof filtros[chave] === "string" ? (filtros[chave] as string).slice(0, 60) : "";

  const hoje = hojeSP();
  const dataBuscada = ehDataValida(texto("data")) ? texto("data") : null;
  // Mês mostrado: o pedido (?mes=), senão o da data buscada, senão o atual
  const mesMinimo = hoje.slice(0, 7);
  const mesMaximo = somarMeses(mesMinimo, MESES_A_FRENTE);
  const pedido = ehMesValido(texto("mes")) ? texto("mes") : (dataBuscada?.slice(0, 7) ?? mesMinimo);
  const mes = pedido < mesMinimo ? mesMinimo : pedido > mesMaximo ? mesMaximo : pedido;

  // Tudo ao mesmo tempo (uma ida ao banco em vez de várias seguidas)
  const [musico, eu, linhas] = await Promise.all([
    obterPerfilPublico(id),
    obterMeuPerfil(),
    agendaDoMusico(id, primeiroDia(mes), ultimoDia(mes)),
  ]);
  if (!musico) notFound();
  const ehVoce = musico.id === eu.id;

  if (!ehVoce) await registrarMetricaDepois("ver_perfil", { perfil: id });

  const atualizacao = descreverAtualizacao(musico.agenda_atualizada_em);

  // Leva os filtros da busca para a mensagem do WhatsApp
  const contexto = new URLSearchParams();
  for (const chave of ["data", "inicio", "fim", "instrumento", "cidade"])
    if (texto(chave)) contexto.set(chave, texto(chave));
  const sufixo = contexto.size ? `?${contexto}` : "";
  // Para "Chamar para este dia": mesmos filtros, mas a data é a do dia tocado
  const semData = new URLSearchParams(contexto);
  semData.delete("data");
  const contextoDia = semData.size ? `${semData}&` : "";

  // Links das setas do mês (mantém os filtros da busca)
  const hrefMes = (m: string) => {
    const q = new URLSearchParams(contexto);
    q.set("mes", m);
    return `/musico/${id}?${q}`;
  };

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
      <ListaVideos videos={musico.videos} />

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

      {/* Agenda: mês com dias clicáveis (só horários; sem nome, local ou cachê) */}
      <div className="mt-6">
        <AgendaPublica
          key={mes}
          mes={mes}
          hoje={hoje}
          dias={montarDias(linhas)}
          hrefAnterior={mes > mesMinimo ? hrefMes(somarMeses(mes, -1)) : null}
          hrefProximo={mes < mesMaximo ? hrefMes(somarMeses(mes, 1)) : null}
          diaInicial={dataBuscada}
          atualizacao={atualizacao}
          contato={ehVoce ? null : { modelo: `/chamar/${musico.id}?${contextoDia}data={dia}`, rotulo: "Chamar para este dia" }}
        />
      </div>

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
