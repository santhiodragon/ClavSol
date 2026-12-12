import {
  contatosPendentes,
  meuLinkAgenda,
  listarBloqueios,
  listarCidades,
  listarEventos,
  obterMeuPerfil,
  obterSomInstrumento,
  proximosEventos,
  resumoFinanceiro,
} from "@/lib/dados";
import { ehDataValida, ehMesValido, hojeSP, mesAtualSP, primeiroDia, ultimoDia } from "@/lib/datas";
import { VisaoAgenda } from "./VisaoAgenda";

// AGENDA — tela principal. Endereços: /agenda?mes=2026-12&dia=2026-12-19
export default async function Agenda({ searchParams }: PageProps<"/agenda">) {
  const params = await searchParams;
  const hoje = hojeSP();

  const mesParam = typeof params.mes === "string" ? params.mes : null;
  const mes = ehMesValido(mesParam) ? mesParam : mesAtualSP();

  // Dia aberto: o da URL (se for deste mês) ou hoje (se hoje estiver no mês)
  const diaParam = typeof params.dia === "string" ? params.dia : null;
  const diaSelecionado =
    ehDataValida(diaParam) && diaParam.startsWith(mes)
      ? diaParam
      : hoje.startsWith(mes)
        ? hoje
        : null;

  const inicio = primeiroDia(mes);
  const fim = ultimoDia(mes);

  const [perfil, eventosDoMes, bloqueiosDoMes, proximos, cidades, somInstrumento, resumo, pendentes, codigoAgenda] =
    await Promise.all([
    obterMeuPerfil(),
    listarEventos(inicio, fim),
    listarBloqueios(inicio, fim),
    proximosEventos(hoje, 5),
    listarCidades(),
    obterSomInstrumento(),
    resumoFinanceiro(mes, hoje),
    contatosPendentes(),
    meuLinkAgenda(),
  ]);

  return (
    <VisaoAgenda
      // Recomeça o dia escolhido quando o mês/dia vem novo do servidor
      key={`${mes}-${diaSelecionado}`}
      primeiroNome={perfil.nome.split(" ")[0]}
      instrumentoSom={somInstrumento.nome}
      atualizadaEm={perfil.agenda_atualizada_em}
      mes={mes}
      hoje={hoje}
      diaSelecionado={diaSelecionado}
      eventosDoMes={eventosDoMes}
      bloqueiosDoMes={bloqueiosDoMes}
      proximos={proximos}
      nomesCidades={Object.fromEntries(cidades.map((c) => [c.id, c.nome]))}
      resumo={resumo}
      deuCertoPendentes={pendentes.length}
      codigoAgenda={codigoAgenda?.endereco ?? null}
    />
  );
}
