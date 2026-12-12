import { ImageResponse } from "next/og";
import { type DiaAgenda, diasLivres, situacaoDoDia } from "@/lib/agendaPublica";
import { hojeSP, somarDias } from "@/lib/datas";
import { LOGO_PNG } from "@/lib/logoImagem";

// Desenho do cartão de prévia do link da agenda (usado pela opengraph-image)

export const TAMANHO = { width: 1200, height: 630 };
const size = TAMANHO;
const COR = { fundo: "#0f0d0b", cartao: "#1a1714", borda: "#2e2925", texto: "#f5efe6", suave: "#a89f94", ouro: "#f5b83d", livre: "#4ade80" };
const SEMANA = ["D", "S", "T", "Q", "Q", "S", "S"];

// Foto do Google como imagem embutida (se não vier em 2,5 s, usa as iniciais)
export async function fotoEmbutida(url: string | null): Promise<string | null> {
  if (!url || !url.startsWith("https://")) return null;
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(2500), next: { revalidate: 86400 } });
    const tipo = r.headers.get("content-type") ?? "";
    if (!r.ok || !tipo.startsWith("image/")) return null;
    const bytes = Buffer.from(await r.arrayBuffer());
    if (bytes.length > 2_000_000) return null;
    return `data:${tipo};base64,${bytes.toString("base64")}`;
  } catch {
    return null;
  }
}

export function desenharCartao(
  perfil: { nome: string; instrumentos: string[] },
  dias: Record<string, DiaAgenda>,
  foto: string | null,
) {
  const hoje = hojeSP();
  const livres = diasLivres(dias, 30);
  const iniciais = perfil.nome
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
  const proximos = Array.from({ length: 14 }, (_, i) => somarDias(hoje, i));

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: COR.fundo, color: COR.texto, padding: "56px 64px", fontFamily: "sans-serif" }}>
        {/* Topo: foto, nome e instrumentos */}
        <div style={{ display: "flex", alignItems: "center", gap: 36 }}>
          {foto ? (
            // eslint-disable-next-line @next/next/no-img-element -- imagem do cartão (next/og), não da página
            <img src={foto} width={150} height={150} alt="" style={{ borderRadius: 999, border: `4px solid ${COR.ouro}`, objectFit: "cover" }} />
          ) : (
            <div style={{ width: 150, height: 150, borderRadius: 999, background: COR.cartao, border: `4px solid ${COR.ouro}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 60, fontWeight: 700, color: COR.ouro }}>
              {iniciais}
            </div>
          )}
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 28, color: COR.suave }}>Agenda de</div>
            <div style={{ fontSize: 64, fontWeight: 700, lineHeight: 1.1 }}>{perfil.nome}</div>
            <div style={{ fontSize: 32, color: COR.suave, marginTop: 6 }}>{perfil.instrumentos.join(" · ")}</div>
          </div>
        </div>

        {/* Datas livres + próximas 2 semanas */}
        <div style={{ display: "flex", alignItems: "center", gap: 48, marginTop: 52 }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 110, fontWeight: 800, color: COR.ouro, lineHeight: 1 }}>{String(livres)}</div>
            <div style={{ fontSize: 28, color: COR.suave, marginTop: 8 }}>{`${livres === 1 ? "data livre" : "datas livres"} em 30 dias`}</div>
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            {proximos.map((d) => {
              const s = situacaoDoDia(dias[d]);
              const fundo = s === "livre" ? "transparent" : s === "parcial" ? "transparent" : COR.borda;
              const borda = s === "livre" ? COR.livre : s === "parcial" ? COR.ouro : COR.borda;
              const cor = s === "livre" ? COR.livre : s === "parcial" ? COR.ouro : COR.suave;
              const semana = SEMANA[new Date(`${d}T12:00:00Z`).getUTCDay()];
              return (
                <div key={d} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
                  <div style={{ fontSize: 18, color: COR.suave }}>{semana}</div>
                  <div style={{ width: 44, height: 44, borderRadius: 10, background: fundo, border: `2px ${s === "parcial" ? "dashed" : "solid"} ${borda}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, fontWeight: 700, color: cor, textDecoration: s === "bloqueado" ? "line-through" : "none" }}>
                    {String(Number(d.slice(8)))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Rodapé */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginTop: "auto" }}>
          <div style={{ fontSize: 30, color: COR.texto }}>Toque para ver os horários e pedir uma data</div>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- imagem do cartão (next/og), não da página */}
            <img src={LOGO_PNG} width={84} height={84} alt="" />
            <div style={{ display: "flex", fontSize: 26, color: COR.suave }}>Tá Livre?</div>
          </div>
        </div>
      </div>
    ),
    size,
  );
}
