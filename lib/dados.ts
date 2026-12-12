// Camada de acesso a dados: TODA leitura do banco feita no servidor passa
// por aqui. Cada função confere quem é o usuário antes de buscar.
import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { after } from "next/server";
import type { LinhaAgenda } from "@/lib/agendaPublica";
import { criarClienteServidor } from "@/lib/supabase/server";
import type {
  Bloqueio,
  Cidade,
  Evento,
  Instrumento,
  MeuPerfil,
  MusicoDisponivel,
  PerfilPublico,
  ResumoFinanceiro,
  TipoMetrica,
} from "@/lib/tipos";
import { primeiroDia, somarMeses, ultimoDia } from "@/lib/datas";

// Usuário logado (ou manda para /entrar). "cache" evita repetir a
// consulta várias vezes na mesma página.
// getClaims confere a assinatura do login aqui mesmo no servidor (chave
// pública do Supabase, guardada em cache), sem uma ida extra ao Supabase a
// cada tela. As ações que gravam dados continuam usando getUser.
export const obterUsuario = cache(async () => {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.auth.getClaims();
  let id = data?.claims?.sub;
  if (!id && error) id = (await supabase.auth.getUser()).data.user?.id; // conferência pelo Supabase
  if (!id) redirect("/entrar");
  return { id };
});

export const obterMeuPerfil = cache(async (): Promise<MeuPerfil> => {
  const usuario = await obterUsuario();
  const supabase = await criarClienteServidor();

  const { data, error } = await supabase
    .from("perfis")
    .select(
      `id, nome, foto_url, whatsapp, instagram, toca_desde, videos, trabalhos_confirmados,
       cidade_id, raio_km, onboarding_completo,
       aceitou_termos_em, agenda_atualizada_em, codigo_convite,
       cidades ( nome ),
       perfil_instrumentos ( instrumento_id, instrumentos ( nome, ordem ) )`,
    )
    .eq("id", usuario.id)
    .single();

  if (error || !data) {
    // O perfil é criado automaticamente no 1º login. Se não existir,
    // o SQL do banco provavelmente não foi rodado (passo 2 do README).
    throw new Error(`Perfil não encontrado: ${error?.message ?? "sem dados"}`);
  }

  const { cidades, perfil_instrumentos, ...perfil } = data as typeof data & {
    cidades: { nome: string } | null;
    perfil_instrumentos: { instrumento_id: number; instrumentos: { nome: string; ordem: number } | null }[];
  };

  const instrumentosOrdenados = [...perfil_instrumentos].sort(
    (a, b) => (a.instrumentos?.ordem ?? 0) - (b.instrumentos?.ordem ?? 0),
  );

  return {
    ...perfil,
    cidade_nome: cidades?.nome ?? null,
    instrumento_ids: instrumentosOrdenados.map((pi) => pi.instrumento_id),
    instrumento_nomes: instrumentosOrdenados.map((pi) => pi.instrumentos?.nome ?? ""),
  };
});

// Instrumento que toca o som de "show confirmado" (preferência só do dono).
// Sem escolha salva: o 1º instrumento do perfil (ou Violão).
export const obterSomInstrumento = cache(async (): Promise<{ id: number | null; nome: string }> => {
  const [usuario, perfil] = await Promise.all([obterUsuario(), obterMeuPerfil()]);
  const supabase = await criarClienteServidor();
  const { data } = await supabase
    .from("preferencias")
    .select("som_instrumento_id, instrumentos ( nome )")
    .eq("perfil_id", usuario.id)
    .maybeSingle();
  const escolhido = data as { som_instrumento_id: number | null; instrumentos: { nome: string } | null } | null;
  if (escolhido?.som_instrumento_id && escolhido.instrumentos) {
    return { id: escolhido.som_instrumento_id, nome: escolhido.instrumentos.nome };
  }
  return { id: null, nome: perfil.instrumento_nomes[0] || "Violão" };
});

// "Deu certo?": trabalhos esperando a MINHA confirmação
export type ContatoPendente = {
  id: string;
  papel: "solicitante" | "musico"; // eu chamei / eu fui chamado
  outro_id: string;
  outro_nome: string;
  outro_foto: string | null;
  data_trabalho: string;
  instrumento: string | null;
};

export async function contatosPendentes(): Promise<ContatoPendente[]> {
  const supabase = await criarClienteServidor();
  const { data } = await supabase.rpc("contatos_pendentes");
  return (data ?? []) as ContatoPendente[];
}

// Registra "fulano chamou ciclano para tal data" (base do "Deu certo?").
// Grava depois da resposta, como as métricas: o WhatsApp abre sem esperar.
export async function registrarContatoDepois(musico: string, data: string, instrumento: string | null) {
  try {
    const supabase = await criarClienteServidor();
    after(async () => {
      try {
        await supabase.rpc("registrar_contato", { p_musico: musico, p_data: data, p_instrumento: instrumento });
      } catch {
        // se falhar, só não pergunta o "Deu certo?" desse contato
      }
    });
  } catch {
    // idem
  }
}

// Painel do dono: só a conta de administrador recebe "true"
export async function souAdmin(): Promise<boolean> {
  const supabase = await criarClienteServidor();
  const { data } = await supabase.rpc("sou_admin");
  return data === true;
}

// Quantos músicos a pessoa já trouxe pelo link de convite
export async function meusConvidados(): Promise<number> {
  const supabase = await criarClienteServidor();
  const { data } = await supabase.rpc("meus_convidados");
  return typeof data === "number" ? data : 0;
}

export const listarCidades = cache(async (): Promise<Cidade[]> => {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.from("cidades").select("id, nome, uf").order("nome");
  if (error) throw new Error(`Erro ao carregar cidades: ${error.message}`);
  return data;
});

export const listarInstrumentos = cache(async (): Promise<Instrumento[]> => {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.from("instrumentos").select("id, nome").order("ordem");
  if (error) throw new Error(`Erro ao carregar instrumentos: ${error.message}`);
  return data;
});

// ---------------------------------------------------------------------
// AGENDA (módulo 2). Eventos e bloqueios são privados: o banco (RLS) só
// devolve os do próprio usuário; o filtro por perfil_id é reforço.
// ---------------------------------------------------------------------
const CAMPOS_EVENTO =
  "id, titulo, data, hora_inicio, hora_fim, local, cidade_id, cache_centavos, status, observacoes, recebido, serie_id";

// Contador do cachê: total confirmado dos últimos 6 meses (até o mês da tela),
// o maior cachê e quanto falta receber de shows que já aconteceram
export async function resumoFinanceiro(mes: string, hoje: string): Promise<ResumoFinanceiro> {
  const usuario = await obterUsuario();
  const supabase = await criarClienteServidor();
  const primeiroMes = somarMeses(mes, -5);
  const [periodo, pendentes] = await Promise.all([
    supabase
      .from("eventos")
      .select("data, cache_centavos")
      .eq("perfil_id", usuario.id)
      .eq("status", "confirmado")
      .gte("data", primeiroDia(primeiroMes))
      .lte("data", ultimoDia(mes)),
    supabase
      .from("eventos")
      .select("cache_centavos")
      .eq("perfil_id", usuario.id)
      .eq("status", "confirmado")
      .eq("recebido", false)
      .lt("data", hoje)
      .not("cache_centavos", "is", null),
  ]);

  const meses = Array.from({ length: 6 }, (_, i) => ({ mes: somarMeses(primeiroMes, i), total: 0, shows: 0 }));
  let maiorCache = 0;
  for (const e of (periodo.data ?? []) as { data: string; cache_centavos: number | null }[]) {
    const alvo = meses.find((m) => e.data.startsWith(m.mes));
    if (!alvo || e.cache_centavos === null) continue;
    alvo.total += e.cache_centavos;
    alvo.shows += 1;
    maiorCache = Math.max(maiorCache, e.cache_centavos);
  }
  const lista = (pendentes.data ?? []) as { cache_centavos: number }[];
  return {
    meses,
    maiorCache,
    faltaReceber: { total: lista.reduce((s, e) => s + e.cache_centavos, 0), shows: lista.length },
  };
}

// Eventos entre duas datas (inclusive), em ordem de data e horário
export async function listarEventos(inicio: string, fim: string): Promise<Evento[]> {
  const usuario = await obterUsuario();
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("eventos")
    .select(CAMPOS_EVENTO)
    .eq("perfil_id", usuario.id)
    .gte("data", inicio)
    .lte("data", fim)
    .order("data")
    .order("hora_inicio", { nullsFirst: true });
  if (error) throw new Error(`Erro ao carregar eventos: ${error.message}`);
  return data as Evento[];
}

// Próximos shows a partir de uma data (sem os cancelados)
export async function proximosEventos(aPartirDe: string, limite = 5): Promise<Evento[]> {
  const usuario = await obterUsuario();
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("eventos")
    .select(CAMPOS_EVENTO)
    .eq("perfil_id", usuario.id)
    .gte("data", aPartirDe)
    .neq("status", "cancelado")
    .order("data")
    .order("hora_inicio", { nullsFirst: true })
    .limit(limite);
  if (error) throw new Error(`Erro ao carregar próximos shows: ${error.message}`);
  return data as Evento[];
}

export async function obterEvento(id: string): Promise<Evento | null> {
  const usuario = await obterUsuario();
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("eventos")
    .select(CAMPOS_EVENTO)
    .eq("perfil_id", usuario.id)
    .eq("id", id)
    .maybeSingle();
  if (error) return null; // id inválido etc.
  return data as Evento | null;
}

// Bloqueios que encostam no período (inclusive)
export async function listarBloqueios(inicio: string, fim: string): Promise<Bloqueio[]> {
  const usuario = await obterUsuario();
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("bloqueios")
    .select("id, data_inicio, data_fim, motivo")
    .eq("perfil_id", usuario.id)
    .lte("data_inicio", fim)
    .gte("data_fim", inicio)
    .order("data_inicio");
  if (error) throw new Error(`Erro ao carregar bloqueios: ${error.message}`);
  return data as Bloqueio[];
}

// ---------------------------------------------------------------------
// BUSCA (módulo 3). Tudo passa por funções do banco que devolvem só
// dados públicos: nunca local, cachê ou nome dos shows de ninguém.
// ---------------------------------------------------------------------
export async function buscarDisponiveis(filtro: {
  instrumentoId: number;
  data: string;
  cidadeId: number;
  raioKm: number;
  horaInicio: string | null; // "21:00"
  horaFim: string | null;
}): Promise<MusicoDisponivel[]> {
  await obterUsuario();
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("buscar_disponiveis", {
    p_instrumento_id: filtro.instrumentoId,
    p_data: filtro.data,
    p_cidade_id: filtro.cidadeId,
    p_raio_km: filtro.raioKm,
    p_hora_inicio: filtro.horaInicio,
    p_hora_fim: filtro.horaFim,
  });
  if (error) throw new Error(`Erro na busca: ${error.message}`);
  const lista = (data ?? []) as Omit<MusicoDisponivel, "toca_desde" | "trabalhos_confirmados">[];
  if (lista.length === 0) return [];

  // Completa com os sinais de experiência (uma consulta só para todos)
  const { data: extras } = await supabase
    .from("perfis")
    .select("id, toca_desde, trabalhos_confirmados")
    .in(
      "id",
      lista.map((m) => m.id),
    );
  const porId = new Map((extras ?? []).map((e) => [e.id as string, e]));
  return lista.map((m) => ({
    ...m,
    toca_desde: (porId.get(m.id)?.toca_desde as number | null) ?? null,
    trabalhos_confirmados: (porId.get(m.id)?.trabalhos_confirmados as number) ?? 0,
  }));
}

// Perfil de outro músico (só cadastros completos aparecem, pelo RLS)
export async function obterPerfilPublico(id: string): Promise<PerfilPublico | null> {
  await obterUsuario();
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("perfis")
    .select(
      `id, nome, foto_url, raio_km, agenda_atualizada_em, onboarding_completo, instagram,
       toca_desde, videos, trabalhos_confirmados,
       cidades ( nome ),
       perfil_instrumentos ( instrumentos ( nome, ordem ) )`,
    )
    .eq("id", id)
    .eq("onboarding_completo", true)
    .maybeSingle();
  if (error || !data) return null;

  const bruto = data as unknown as {
    id: string;
    nome: string;
    foto_url: string | null;
    raio_km: number;
    agenda_atualizada_em: string | null;
    instagram: string | null;
    toca_desde: number | null;
    videos: string[];
    trabalhos_confirmados: number;
    cidades: { nome: string } | null;
    perfil_instrumentos: { instrumentos: { nome: string; ordem: number } | null }[];
  };
  return {
    id: bruto.id,
    nome: bruto.nome,
    foto_url: bruto.foto_url,
    raio_km: bruto.raio_km,
    agenda_atualizada_em: bruto.agenda_atualizada_em,
    instagram: bruto.instagram,
    toca_desde: bruto.toca_desde,
    videos: bruto.videos ?? [],
    trabalhos_confirmados: bruto.trabalhos_confirmados ?? 0,
    cidade_nome: bruto.cidades?.nome ?? null,
    instrumento_nomes: bruto.perfil_instrumentos
      .map((pi) => pi.instrumentos)
      .filter((i): i is { nome: string; ordem: number } => Boolean(i))
      .sort((a, b) => a.ordem - b.ordem)
      .map((i) => i.nome),
  };
}

// WhatsApp de um músico (só para o botão "Chamar"; nunca vai para a tela)
export async function obterWhatsApp(id: string): Promise<{ nome: string; whatsapp: string } | null> {
  await obterUsuario();
  const supabase = await criarClienteServidor();
  const { data } = await supabase
    .from("perfis")
    .select("nome, whatsapp")
    .eq("id", id)
    .eq("onboarding_completo", true)
    .maybeSingle();
  if (!data?.whatsapp) return null;
  return { nome: data.nome, whatsapp: data.whatsapp };
}

// Situação de cada dia de um músico entre duas datas:
// "ocupado" (dia todo) ou "parcial" (só alguns horários). Dia livre não vem.
export async function disponibilidadeDias(
  id: string,
  inicio: string,
  fim: string,
): Promise<Map<string, "ocupado" | "parcial">> {
  await obterUsuario();
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("disponibilidade_dias", {
    p_perfil_id: id,
    p_inicio: inicio,
    p_fim: fim,
  });
  if (error || !data) return new Map();
  return new Map(
    (data as { dia: string; situacao: "ocupado" | "parcial" }[]).map((d) => [d.dia, d.situacao]),
  );
}

// Agenda de um músico num período, só com o que pode ser mostrado
// (horários ocupados e dias bloqueados; sem título, local ou cachê)
export async function agendaDoMusico(id: string, inicio: string, fim: string): Promise<LinhaAgenda[]> {
  await obterUsuario();
  const supabase = await criarClienteServidor();
  const { data } = await supabase.rpc("agenda_do_musico", { p_perfil: id, p_inicio: inicio, p_fim: fim });
  return (data ?? []) as LinhaAgenda[];
}

// MEU link de agenda: código aleatório (sempre) + apelido (se escolhi).
// "endereco" é o que vai no link: /m/<apelido> ou /m/<código>. Cria na 1ª vez.
export async function meuLinkAgenda(): Promise<{ codigo: string; apelido: string | null; endereco: string } | null> {
  const supabase = await criarClienteServidor();
  const { data } = await supabase.rpc("meu_link_agenda_completo").maybeSingle<{ codigo: string; apelido: string | null }>();
  if (!data?.codigo) return null;
  return { ...data, endereco: data.apelido ?? data.codigo };
}

// Registra uma métrica de uso. Nunca derruba a página se falhar.
// Igual à registrarMetrica, mas grava DEPOIS que a tela já foi enviada:
// a pessoa não espera a métrica para ver o resultado.
// (Os cookies são lidos agora; dentro do "after" uma página não pode lê-los.)
export async function registrarMetricaDepois(tipo: TipoMetrica, dados: Record<string, unknown> = {}) {
  try {
    const supabase = await criarClienteServidor();
    after(async () => {
      try {
        await supabase.from("metricas").insert({ tipo, dados });
      } catch {
        // métrica é "bom ter": se falhar, segue a vida
      }
    });
  } catch {
    // idem
  }
}

export async function registrarMetrica(tipo: TipoMetrica, dados: Record<string, unknown> = {}) {
  try {
    const supabase = await criarClienteServidor();
    await supabase.from("metricas").insert({ tipo, dados });
  } catch {
    // métrica é "bom ter": se falhar, segue a vida
  }
}
