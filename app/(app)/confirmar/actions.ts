"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { criarClienteServidor } from "@/lib/supabase/server";

export type RespostaDeuCerto = "confirmado" | "esperando" | "anotado" | "erro";

// Responde o "Deu certo?". Os dois disseram sim → +1 trabalho para cada um.
export async function responderDeuCerto(id: string, fechou: boolean): Promise<RespostaDeuCerto> {
  if (!z.uuid().safeParse(id).success || typeof fechou !== "boolean") return "erro";
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("responder_contato", { p_id: id, p_fechou: fechou });
  if (error || !data || (data as { erro?: string }).erro) return "erro";
  revalidatePath("/", "layout");
  const r = data as { confirmado: boolean; esperando_outro?: boolean };
  if (r.confirmado) return "confirmado";
  return fechou ? "esperando" : "anotado";
}
