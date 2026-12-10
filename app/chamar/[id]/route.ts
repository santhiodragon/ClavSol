// "Chamar no WhatsApp": registra o clique (métrica) e abre a conversa com
// a mensagem pronta. O número nunca aparece na página: só aqui, no servidor.
import { NextResponse, type NextRequest } from "next/server";
import { obterWhatsApp, registrarMetrica } from "@/lib/dados";
import { dataCurta, ehDataValida } from "@/lib/datas";
import { linkWhatsApp, mensagemFreela } from "@/lib/whatsapp";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(request: NextRequest, { params }: RouteContext<"/chamar/[id]">) {
  const { id } = await params;
  const origem = new URL(request.url).origin;
  if (!UUID.test(id)) return NextResponse.redirect(`${origem}/buscar`);

  const busca = request.nextUrl.searchParams;
  const limitar = (valor: string | null) => (valor ? valor.slice(0, 40) : null);
  const data = busca.get("data");
  const instrumento = limitar(busca.get("instrumento"));
  const cidade = limitar(busca.get("cidade"));

  const contato = await obterWhatsApp(id);
  if (!contato) return NextResponse.redirect(`${origem}/musico/${id}`);

  await registrarMetrica("clique_whatsapp", { para: id, data, instrumento, cidade });

  const mensagem = mensagemFreela({
    nome: contato.nome,
    instrumento,
    data: ehDataValida(data) ? dataCurta(data) : null,
    cidade,
  });
  return NextResponse.redirect(linkWhatsApp(contato.whatsapp, mensagem));
}
