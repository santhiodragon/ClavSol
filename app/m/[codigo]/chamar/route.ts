// "Pedir este dia no WhatsApp" a partir do link da agenda (sem login).
// O número só aparece aqui, no redirecionamento — nunca na página.
import { NextResponse, type NextRequest } from "next/server";
import { dataPorExtenso, ehDataValida } from "@/lib/datas";
import { criarClientePublico } from "@/lib/supabase/publico";
import { linkWhatsApp } from "@/lib/whatsapp";
import { CODIGO } from "../dados";

export async function GET(request: NextRequest, { params }: RouteContext<"/m/[codigo]/chamar">) {
  const { codigo } = await params;
  const origem = new URL(request.url).origin;
  if (!CODIGO.test(codigo)) return NextResponse.redirect(`${origem}/entrar`);

  const { data } = await criarClientePublico().rpc("whatsapp_por_codigo", { p_codigo: codigo });
  const contato = (data as { nome: string; whatsapp: string }[] | null)?.[0];
  if (!contato) return NextResponse.redirect(`${origem}/m/${codigo}`);

  const primeiro = contato.nome.split(" ")[0];
  const dia = request.nextUrl.searchParams.get("dia");
  const mensagem = ehDataValida(dia)
    ? `Oi, ${primeiro}! Vi sua agenda no Tá Livre? e queria saber se você topa um trampo dia ${dia.slice(8)}/${dia.slice(5, 7)} (${dataPorExtenso(dia).split(",")[0].replace("-feira", "")}). Pode ser?`
    : `Oi, ${primeiro}! Vi sua agenda no Tá Livre? e queria falar com você sobre uma data.`;
  return NextResponse.redirect(linkWhatsApp(contato.whatsapp, mensagem));
}
