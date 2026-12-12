"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { criarClienteServidor } from "@/lib/supabase/server";

// Sair da conta
export async function sair() {
  const supabase = await criarClienteServidor();
  await supabase.auth.signOut();
  redirect("/entrar");
}

// Instrumento do som de "show confirmado" (só o dono vê: tabela preferencias)
export async function salvarSomInstrumento(instrumentoId: number) {
  if (!Number.isInteger(instrumentoId) || instrumentoId < 1 || instrumentoId > 32767) return;
  const supabase = await criarClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/entrar");
  // upsert: cria na 1ª vez, depois só troca (id inexistente é barrado pelo banco)
  await supabase
    .from("preferencias")
    .upsert({ perfil_id: user.id, som_instrumento_id: instrumentoId, atualizado_em: new Date().toISOString() });
  revalidatePath("/", "layout"); // a agenda passa a tocar o instrumento novo
}

// Nome do link da agenda (/m/<apelido>). Vazio = volta para o código.
export type EstadoApelido = { erro: string | null; ok: boolean };

export async function salvarApelido(_anterior: EstadoApelido, formData: FormData): Promise<EstadoApelido> {
  const apelido = String(formData.get("apelido") ?? "")
    .trim()
    .toLowerCase()
    .replace(/^@/, "");
  if (apelido && !/^[a-z0-9][a-z0-9._]{2,29}$/.test(apelido)) {
    return { erro: "Use de 3 a 30 letras sem acento, números, ponto ou _ (começando com letra ou número).", ok: false };
  }
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("definir_apelido_agenda", { p_apelido: apelido });
  if (error) return { erro: "Não deu para salvar. Tente de novo.", ok: false };
  if (data === "em_uso") return { erro: "Esse nome já tá sendo usado. Tente outro.", ok: false };
  if (data === "invalido") return { erro: "Esse nome não pode ser usado. Tente outro.", ok: false };
  revalidatePath("/", "layout");
  return { erro: null, ok: true };
}

export type EstadoExclusao = { erro: string | null };

// Excluir conta e TODOS os dados (direito do titular — LGPD).
// O banco apaga em cascata: perfil, instrumentos, eventos e bloqueios.
export async function excluirConta(
  _estadoAnterior: EstadoExclusao,
  formData: FormData,
): Promise<EstadoExclusao> {
  if (String(formData.get("confirmacao") ?? "").trim().toUpperCase() !== "EXCLUIR") {
    return { erro: 'Digite EXCLUIR para confirmar.' };
  }

  const supabase = await criarClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/entrar");

  // Função do banco que apaga o próprio usuário (e tudo dele, em cascata)
  const { error } = await supabase.rpc("excluir_minha_conta");
  if (error) return { erro: "Não foi possível excluir agora. Tente de novo em instantes." };

  await supabase.auth.signOut();
  redirect("/entrar?conta=excluida");
}
