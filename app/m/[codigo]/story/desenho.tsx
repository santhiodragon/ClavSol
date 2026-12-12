import { ImageResponse } from "next/og";
import { type DiaAgenda, situacaoDoDia } from "@/lib/agendaPublica";
import { gradeDoMes, hojeSP, nomeDoMes } from "@/lib/datas";
import { TEMAS } from "@/lib/temasStory";

// Desenho do STORY da agenda (1080×1920). Só livre/ocupado por dia:
// nunca nome do show, local ou cachê.

const SEMANA = ["D", "S", "T", "Q", "Q", "S", "S"];

export function desenharStory(
  perfil: { nome: string; instrumentos: string[] },
  dias: Record<string, DiaAgenda>,
  foto: string | null,
  mes: string,
  tema: string,
) {
  const COR = TEMAS[tema] ?? TEMAS.noite;
  const hoje = hojeSP();
  const grade = gradeDoMes(mes);
  const nomeMes = nomeDoMes(mes).split(" ")[0]!; // "dezembro"
  const livres = grade.flat().filter((d) => d && d >= hoje && ["livre", "parcial"].includes(situacaoDoDia(dias[d]))).length;
  const iniciais = perfil.nome
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          backgroundImage: COR.fundo,
          color: COR.texto,
          padding: "110px 70px 90px",
        }}
      >
        <div style={{ display: "flex", fontSize: 34, letterSpacing: 8, color: COR.ouro }}>{`AGENDA DE ${nomeMes.toUpperCase()}`}</div>

        {foto ? (
          // eslint-disable-next-line @next/next/no-img-element -- imagem do story (next/og), não da página
          <img src={foto} width={240} height={240} alt="" style={{ marginTop: 56, borderRadius: 999, border: `6px solid ${COR.ouro}`, objectFit: "cover" }} />
        ) : (
          <div style={{ marginTop: 56, width: 240, height: 240, borderRadius: 999, border: `6px solid ${COR.ouro}`, background: COR.cartao, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 96, color: COR.ouro }}>
            {iniciais}
          </div>
        )}
        <div style={{ display: "flex", marginTop: 36, fontSize: 76, fontWeight: 700, textAlign: "center" }}>{perfil.nome}</div>
        <div style={{ display: "flex", marginTop: 10, fontSize: 38, color: COR.suave }}>{perfil.instrumentos.join(" · ")}</div>

        {/* Calendário do mês */}
        <div style={{ display: "flex", flexDirection: "column", marginTop: 60, padding: "36px 34px", width: 940, borderRadius: 48, background: COR.cartao, border: `2px solid ${COR.borda}` }}>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            {SEMANA.map((l, i) => (
              <div key={i} style={{ display: "flex", width: 112, justifyContent: "center", fontSize: 30, color: COR.suave }}>
                {l}
              </div>
            ))}
          </div>
          {grade.map((semana, i) => (
            <div key={i} style={{ display: "flex", justifyContent: "space-between", marginTop: 14 }}>
              {semana.map((d, j) => {
                if (!d) return <div key={j} style={{ display: "flex", width: 112, height: 96 }} />;
                const s = situacaoDoDia(dias[d]);
                const passado = d < hoje;
                const livre = s === "livre" || s === "parcial";
                const cor = s === "livre" ? COR.livre : s === "parcial" ? COR.ouro : COR.suave;
                return (
                  <div
                    key={j}
                    style={{
                      display: "flex",
                      width: 112,
                      height: 96,
                      borderRadius: 22,
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 40,
                      fontWeight: 700,
                      color: cor,
                      opacity: passado ? 0.3 : 1,
                      background: !passado && !livre ? COR.borda : "transparent",
                      border: passado ? "3px solid transparent" : `3px ${s === "parcial" ? "dashed" : "solid"} ${livre ? cor : COR.borda}`,
                      textDecoration: !passado && s === "bloqueado" ? "line-through" : "none",
                    }}
                  >
                    {String(Number(d.slice(8)))}
                  </div>
                );
              })}
            </div>
          ))}
          <div style={{ display: "flex", justifyContent: "center", gap: 40, marginTop: 30, fontSize: 28, color: COR.suave }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{ display: "flex", width: 26, height: 26, borderRadius: 7, border: `3px solid ${COR.livre}` }} />
              Livre
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{ display: "flex", width: 26, height: 26, borderRadius: 7, border: `3px dashed ${COR.ouro}` }} />
              Parte do dia
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{ display: "flex", width: 26, height: 26, borderRadius: 7, background: COR.borda }} />
              Ocupado
            </div>
          </div>
        </div>

        {/* Destaque e chamada */}
        <div style={{ display: "flex", alignItems: "baseline", gap: 22, marginTop: 56 }}>
          <div style={{ display: "flex", fontSize: 120, fontWeight: 800, color: COR.ouro, lineHeight: 1 }}>{String(livres)}</div>
          <div style={{ display: "flex", fontSize: 44 }}>{livres === 1 ? "data livre" : "datas livres"}</div>
        </div>
        <div style={{ display: "flex", marginTop: "auto", flexDirection: "column", alignItems: "center", gap: 18 }}>
          <div style={{ display: "flex", padding: "22px 54px", borderRadius: 999, background: COR.botao, color: COR.textoBotao, fontSize: 40, fontWeight: 700 }}>
            Escolha o dia no link da bio
          </div>
          <div style={{ display: "flex", fontSize: 34, color: COR.ouro, fontWeight: 700 }}>Tá Livre?</div>
        </div>
      </div>
    ),
    {
      width: 1080,
      height: 1920,
      headers: { "Cache-Control": "public, max-age=300" }, // 5 min: sempre perto de atualizada
    },
  );
}
