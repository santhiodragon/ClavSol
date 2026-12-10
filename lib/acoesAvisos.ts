"use server";
// Ações do servidor para os avisos no celular
import { z } from "zod";
import { criarClienteServidor } from "@/lib/supabase/server";

const esquema = z.object({
  endpoint: z.url({ protocol: /^https$/ }).max(1000),
  p256dh: z.string().regex(/^[A-Za-z0-9_-]{20,200}$/),
  auth: z.string().regex(/^[A-Za-z0-9_-]{8,100}$/),
});

// Guarda o "endereço" de aviso deste celular (só a própria pessoa)
export async function salvarInscricao(endpoint: string, p256dh: string, auth: string): Promise<boolean> {
  const dados = esquema.safeParse({ endpoint, p256dh, auth });
  if (!dados.success) return false;
  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("salvar_inscricao_push", {
    p_endpoint: dados.data.endpoint,
    p_p256dh: dados.data.p256dh,
    p_auth: dados.data.auth,
  });
  return !error;
}

export async function removerInscricao(endpoint: string) {
  if (typeof endpoint !== "string" || endpoint.length > 1000) return;
  const supabase = await criarClienteServidor();
  await supabase.rpc("remover_inscricao_push", { p_endpoint: endpoint });
}

// Manda um aviso de teste para os celulares da própria pessoa
export async function testarAviso(): Promise<number> {
  const supabase = await criarClienteServidor();
  const { data } = await supabase.functions.invoke<{ enviados?: number }>("notificar", { body: { acao: "teste" } });
  return data?.enviados ?? 0;
}

// ---------------------------------------------------------------------
// Chamada urgente: avisa no celular os músicos livres da busca.
// Grátis por enquanto (limite de 3 por dia). No futuro: R$ 9,90.
// ---------------------------------------------------------------------
export type EstadoChamada = { mensagem: string | null; erro: boolean };

const esquemaChamada = z.object({
  instrumento_id: z.coerce.number().int().min(1).max(32767),
  data: z.iso.date(),
  cidade_id: z.coerce.number().int().min(1).max(32767),
  raio_km: z.coerce.number().int().min(1).max(300),
  hora_inicio: z.union([z.literal(""), z.iso.time()]).optional(),
  hora_fim: z.union([z.literal(""), z.iso.time()]).optional(),
});

export async function enviarChamada(_anterior: EstadoChamada, formData: FormData): Promise<EstadoChamada> {
  const dados = esquemaChamada.safeParse(Object.fromEntries(formData));
  if (!dados.success) return { mensagem: "Não deu para enviar. Faça a busca de novo.", erro: true };

  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.functions.invoke<{ enviados?: number; erro?: string }>("notificar", {
    body: {
      acao: "chamada",
      ...dados.data,
      hora_inicio: dados.data.hora_inicio || null,
      hora_fim: dados.data.hora_fim || null,
    },
  });
  if (error || !data) return { mensagem: "Não deu para enviar agora. Tente de novo em instantes.", erro: true };
  if (data.erro === "limite")
    return { mensagem: "Você já fez 3 chamadas nas últimas 24 horas. Chame no WhatsApp por enquanto.", erro: true };
  if (data.erro === "data") return { mensagem: "Essa data já passou.", erro: true };
  if (data.erro) return { mensagem: "Complete seu perfil para fazer chamadas.", erro: true };

  const n = data.enviados ?? 0;
  if (n === 0)
    return {
      mensagem: "Ninguém dessa lista ligou os avisos no celular ainda. Chame direto no WhatsApp.",
      erro: true,
    };
  return {
    mensagem: n === 1 ? "Pronto! 1 músico foi avisado no celular." : `Pronto! ${n} músicos foram avisados no celular.`,
    erro: false,
  };
}
