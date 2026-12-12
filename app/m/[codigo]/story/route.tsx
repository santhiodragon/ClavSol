import { type NextRequest } from "next/server";
import { montarDias } from "@/lib/agendaPublica";
import { ehMesValido, hojeSP, primeiroDia, somarMeses, ultimoDia } from "@/lib/datas";
import { fotoEmbutida } from "../cartao";
import { agendaDoLink } from "../dados";
import { desenharStory } from "./desenho";

// STORY DA AGENDA (1080×1920, tamanho do story do Instagram) — /m/<link>/story?mes=&tema=
// A "arte da agenda do mês" que o músico já posta: pronta, sempre
// atualizada, com o tema de cor que ele escolher.
export async function GET(request: NextRequest, { params }: RouteContext<"/m/[codigo]/story">) {
  const { codigo } = await params;
  const hoje = hojeSP();
  const pedido = request.nextUrl.searchParams.get("mes");
  const mesAtual = hoje.slice(0, 7);
  const mes = ehMesValido(pedido) && pedido >= mesAtual && pedido <= somarMeses(mesAtual, 5) ? pedido : mesAtual;

  const r = await agendaDoLink(codigo, primeiroDia(mes), ultimoDia(mes));
  if (!r) return new Response("Não encontrado", { status: 404 });

  return desenharStory(
    r.perfil,
    montarDias(r.dias),
    await fotoEmbutida(r.perfil.foto_url),
    mes,
    request.nextUrl.searchParams.get("tema") ?? "noite",
  );
}
