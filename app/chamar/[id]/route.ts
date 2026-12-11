// "Chamar no WhatsApp": registra o clique (métrica) e abre a conversa com
// a mensagem pronta. O número nunca aparece na página: só aqui, no servidor.
import { NextResponse, type NextRequest } from "next/server";
import { obterWhatsApp, registrarContatoDepois, registrarMetricaDepois } from "@/lib/dados";
import { dataCurta, ehDataValida, ehHoraValida, faixaHorario } from "@/lib/datas";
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
  const inicio = busca.get("inicio");
  const fim = busca.get("fim");
  const horaInicio = ehHoraValida(inicio) ? inicio : null;
  const horaFim = horaInicio && ehHoraValida(fim) ? fim : null;

  const contato = await obterWhatsApp(id);
  if (!contato) return NextResponse.redirect(`${origem}/musico/${id}`);

  await registrarMetricaDepois("clique_whatsapp", { para: id, data, inicio: horaInicio, instrumento, cidade });
  // Chamou para uma data → no dia seguinte, os dois recebem o "Deu certo?"
  if (ehDataValida(data)) await registrarContatoDepois(id, data, instrumento);

  const mensagem = mensagemFreela({
    nome: contato.nome,
    instrumento,
    data: ehDataValida(data) ? dataCurta(data) : null,
    horario: faixaHorario(horaInicio, horaFim),
    cidade,
  });
  return NextResponse.redirect(linkWhatsApp(contato.whatsapp, mensagem));
}
