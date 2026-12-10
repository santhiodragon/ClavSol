// "Ver Instagram": registra o clique (métrica) e abre o perfil no Instagram
// (no celular, abre direto no app do Instagram).
import { NextResponse, type NextRequest } from "next/server";
import { obterPerfilPublico, registrarMetricaDepois } from "@/lib/dados";
import { linkInstagram } from "@/lib/instagram";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(request: NextRequest, { params }: RouteContext<"/insta/[id]">) {
  const { id } = await params;
  const origem = new URL(request.url).origin;
  if (!UUID.test(id)) return NextResponse.redirect(`${origem}/buscar`);

  const musico = await obterPerfilPublico(id);
  if (!musico?.instagram) return NextResponse.redirect(`${origem}/musico/${id}`);

  await registrarMetricaDepois("clique_instagram", { para: id });
  return NextResponse.redirect(linkInstagram(musico.instagram));
}
