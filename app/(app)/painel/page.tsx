import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { souAdmin } from "@/lib/dados";
import { criarClienteServidor } from "@/lib/supabase/server";
import { type Painel, VisaoPainel } from "./VisaoPainel";

// PAINEL DO DONO — só a conta de administrador abre.
// Para qualquer outra pessoa a página "não existe" (404), e o banco também
// recusa os números (dupla trava: conta + e-mail).

export const metadata: Metadata = { title: "Painel", robots: { index: false, follow: false } };

export default async function PainelDono() {
  if (!(await souAdmin())) notFound();
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("painel_admin");
  if (error || !data) notFound();
  return <VisaoPainel p={data as Painel} />;
}
