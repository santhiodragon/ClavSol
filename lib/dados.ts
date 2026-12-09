// Camada de acesso a dados: TODA leitura do banco feita no servidor passa
// por aqui. Cada função confere quem é o usuário antes de buscar.
import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { criarClienteServidor } from "@/lib/supabase/server";
import type { Bloqueio, Cidade, Evento, Instrumento, MeuPerfil } from "@/lib/tipos";

// Usuário logado (ou manda para /entrar). "cache" evita repetir a
// consulta várias vezes na mesma página.
export const obterUsuario = cache(async () => {
  const supabase = await criarClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/entrar");
  return user;
});

export const obterMeuPerfil = cache(async (): Promise<MeuPerfil> => {
  const usuario = await obterUsuario();
  const supabase = await criarClienteServidor();

  const { data, error } = await supabase
    .from("perfis")
    .select(
      `id, nome, foto_url, whatsapp, cidade_id, raio_km, onboarding_completo,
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
  "id, titulo, data, hora_inicio, hora_fim, local, cidade_id, cache_centavos, status, observacoes";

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
