import { ImageResponse } from "next/og";
import { montarDias } from "@/lib/agendaPublica";
import { hojeSP, somarDias } from "@/lib/datas";
import { desenharCartao, TAMANHO } from "./cartao";
import { agendaDoLink } from "./dados";

// Cartão que aparece quando o link da agenda é colado no WhatsApp:
// foto, nome, instrumentos, quantas datas livres e as próximas 2 semanas
// em cores. É o que faz o link parecer de profissional, não de robô.

export const alt = "Agenda no Tá Livre?";
export const size = TAMANHO;
export const contentType = "image/png";

// Foto do Google como imagem embutida (se não vier em 2,5 s, usa as iniciais)
async function fotoEmbutida(url: string | null): Promise<string | null> {
  if (!url || !url.startsWith("https://")) return null;
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(2500) });
    const tipo = r.headers.get("content-type") ?? "";
    if (!r.ok || !tipo.startsWith("image/")) return null;
    const bytes = Buffer.from(await r.arrayBuffer());
    if (bytes.length > 2_000_000) return null;
    return `data:${tipo};base64,${bytes.toString("base64")}`;
  } catch {
    return null;
  }
}

export default async function Imagem({ params }: { params: Promise<{ codigo: string }> }) {
  const { codigo } = await params;
  const hoje = hojeSP();
  const r = await agendaDoLink(codigo, hoje, somarDias(hoje, 29));
  if (!r) {
    return new ImageResponse(
      (
        <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#0f0d0b", color: "#f5b83d", fontSize: 96, fontWeight: 700 }}>
          Tá Livre?
        </div>
      ),
      size,
    );
  }
  return desenharCartao(r.perfil, montarDias(r.dias), await fotoEmbutida(r.perfil.foto_url));
}
