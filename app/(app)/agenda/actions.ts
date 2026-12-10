"use server";

// Ações da agenda: criar/editar/excluir shows, bloquear dias e
// confirmar que a agenda está em dia. Toda ação confere o usuário no
// servidor; o banco (RLS) garante que ninguém mexe na agenda de outro.
import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { criarClienteServidor } from "@/lib/supabase/server";
import { ehDataValida, hojeSP } from "@/lib/datas";
import { reaisParaCentavos } from "@/lib/dinheiro";
import { datasDaSerie } from "@/lib/repeticao";

export type EstadoAcao = { erro: string | null };

const opcional = (max: number, mensagem: string) =>
  z
    .string()
    .trim()
    .max(max, mensagem)
    .transform((v) => (v === "" ? null : v));

const hora = z
  .string()
  .trim()
  .refine((v) => v === "" || /^([01]\d|2[0-3]):[0-5]\d$/.test(v), "Horário inválido.")
  .transform((v) => (v === "" ? null : v));

const data = z.string().refine((v) => ehDataValida(v), "Data inválida.");

async function usuarioLogado() {
  const supabase = await criarClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/entrar");
  return { supabase, user };
}

// `salvo`: status do show salvo, para a agenda tocar o som certo
function voltarParaODia(dia: string, salvo?: string): never {
  revalidatePath("/", "layout"); // limpa o cache das telas (agenda, busca, perfil)
  redirect(`/agenda?mes=${dia.slice(0, 7)}&dia=${dia}${salvo ? `&salvo=${salvo}` : ""}`);
}

// ---------------------------------------------------------------------
// SHOWS
// ---------------------------------------------------------------------
const esquemaEvento = z.object({
  id: z.union([z.literal(""), z.uuid()]),
  titulo: z.string().trim().min(1, "Dê um nome ao show.").max(100, "Nome muito longo."),
  data,
  hora_inicio: hora,
  hora_fim: hora,
  local: opcional(150, "Local muito longo."),
  cidade_id: z
    .string()
    .transform((v) => (v === "" ? null : Number(v)))
    .refine((v) => v === null || (Number.isInteger(v) && v > 0), "Cidade inválida."),
  cache: z.string().transform((v, ctx) => {
    const centavos = reaisParaCentavos(v);
    if (Number.isNaN(centavos) || (centavos !== null && centavos > 100_000_00)) {
      ctx.addIssue({ code: "custom", message: "Cachê inválido. Ex.: 350 ou 350,00" });
      return z.NEVER;
    }
    return centavos;
  }),
  status: z.enum(["confirmado", "pendente", "cancelado"]),
  observacoes: opcional(500, "Observações muito longas (máx. 500 letras)."),
  repetir: z.enum(["nao", "semanal", "quinzenal", "mensal"]),
  repetir_ate: z.string(),
});

export async function salvarEvento(_anterior: EstadoAcao, formData: FormData): Promise<EstadoAcao> {
  const { supabase, user } = await usuarioLogado();

  const texto = (campo: string) => String(formData.get(campo) ?? "");
  const resultado = esquemaEvento.safeParse({
    id: texto("id"),
    titulo: texto("titulo"),
    data: texto("data"),
    hora_inicio: texto("hora_inicio"),
    hora_fim: texto("hora_fim"),
    local: texto("local"),
    cidade_id: texto("cidade_id"),
    cache: texto("cache"),
    status: texto("status") || "confirmado",
    observacoes: texto("observacoes"),
    repetir: texto("repetir") || "nao",
    repetir_ate: texto("repetir_ate"),
  });
  if (!resultado.success) {
    return { erro: resultado.error.issues[0]?.message ?? "Confira os dados." };
  }

  const { id, cache, repetir, repetir_ate, ...campos } = resultado.data;
  const registro = { ...campos, cache_centavos: cache };

  if (id) {
    const { data: alterados, error } = await supabase
      .from("eventos")
      .update(registro)
      .eq("id", id)
      .eq("perfil_id", user.id)
      .select("id");
    if (error || !alterados?.length) return { erro: "Não foi possível salvar. Tente de novo." };
  } else {
    // Show novo: 1 dia, ou vários se "repetir" (todos com o mesmo serie_id)
    const datas = datasDaSerie(registro.data, repetir, repetir_ate);
    if (repetir !== "nao" && datas.length < 2) {
      return { erro: "Para repetir, escolha uma data final depois do primeiro show." };
    }
    const serie_id = datas.length > 1 ? crypto.randomUUID() : null;
    const { error } = await supabase
      .from("eventos")
      .insert(datas.map((dia) => ({ ...registro, data: dia, serie_id, perfil_id: user.id })));
    if (error) return { erro: "Não foi possível salvar. Tente de novo." };
  }

  voltarParaODia(registro.data, registro.status);
}

export async function excluirEvento(formData: FormData) {
  const { supabase, user } = await usuarioLogado();
  const id = z.uuid().safeParse(formData.get("id"));
  const dia = String(formData.get("data") ?? "");
  const serie = z.uuid().safeParse(formData.get("serie"));
  if (serie.success && ehDataValida(dia)) {
    // "Excluir este e os próximos" de um show que se repete
    await supabase
      .from("eventos")
      .delete()
      .eq("serie_id", serie.data)
      .gte("data", dia)
      .eq("perfil_id", user.id);
  } else if (id.success) {
    await supabase.from("eventos").delete().eq("id", id.data).eq("perfil_id", user.id);
  }
  voltarParaODia(ehDataValida(dia) ? dia : hojeSP());
}

// "Já recebi o cachê" (contador do cachê)
export async function marcarRecebido(id: string, recebido: boolean) {
  const { supabase, user } = await usuarioLogado();
  if (!z.uuid().safeParse(id).success) return;
  await supabase
    .from("eventos")
    .update({ recebido: recebido === true })
    .eq("id", id)
    .eq("perfil_id", user.id);
  revalidatePath("/", "layout");
}

// ---------------------------------------------------------------------
// BLOQUEIOS ("não pego freela nesses dias")
// ---------------------------------------------------------------------
const esquemaBloqueio = z
  .object({
    data_inicio: data,
    data_fim: data,
    motivo: opcional(100, "Motivo muito longo."),
  })
  .refine((b) => b.data_fim >= b.data_inicio, "A data final precisa ser igual ou depois da inicial.")
  .refine(
    (b) => Date.parse(b.data_fim) - Date.parse(b.data_inicio) <= 366 * 86_400_000,
    "Bloqueie no máximo 1 ano de cada vez.",
  );

export async function salvarBloqueio(_anterior: EstadoAcao, formData: FormData): Promise<EstadoAcao> {
  const { supabase, user } = await usuarioLogado();

  const inicio = String(formData.get("data_inicio") ?? "");
  const resultado = esquemaBloqueio.safeParse({
    data_inicio: inicio,
    data_fim: String(formData.get("data_fim") ?? "") || inicio,
    motivo: String(formData.get("motivo") ?? ""),
  });
  if (!resultado.success) {
    return { erro: resultado.error.issues[0]?.message ?? "Confira as datas." };
  }

  const { error } = await supabase
    .from("bloqueios")
    .insert({ ...resultado.data, perfil_id: user.id });
  if (error) return { erro: "Não foi possível bloquear. Tente de novo." };

  voltarParaODia(resultado.data.data_inicio);
}

export async function excluirBloqueio(formData: FormData) {
  const { supabase, user } = await usuarioLogado();
  const id = z.uuid().safeParse(formData.get("id"));
  const dia = String(formData.get("dia") ?? "");
  if (id.success) {
    await supabase.from("bloqueios").delete().eq("id", id.data).eq("perfil_id", user.id);
  }
  voltarParaODia(ehDataValida(dia) ? dia : hojeSP());
}

// ---------------------------------------------------------------------
// "Minha agenda está em dia": renova o selo que aparece na busca
// ---------------------------------------------------------------------
export async function confirmarAgenda() {
  const { supabase } = await usuarioLogado();
  await supabase.rpc("confirmar_agenda");
  revalidatePath("/", "layout"); // limpa o cache das telas (agenda, busca, perfil)
}
