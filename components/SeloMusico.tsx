import { seloReputacao, textoExperiencia } from "@/lib/experiencia";

// Selo de confiança + tempo de experiência, ex.:
//   [★ Excelente · 12 trabalhos pelo app]  Toca há 15 anos
//   [Novo no app]  Toca há 3 anos
export function SeloMusico({
  trabalhos,
  tocaDesde,
  compacto = false,
  className = "",
}: {
  trabalhos: number;
  tocaDesde: number | null;
  compacto?: boolean; // cartão da busca: texto mais curto
  className?: string;
}) {
  const selo = seloReputacao(trabalhos);
  const texto = compacto ? selo.texto.replace(" pelo app", "") : selo.texto;
  const experiencia = textoExperiencia(tocaDesde);

  return (
    <div className={`flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs ${className}`}>
      <span
        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-medium ${
          selo.novo ? "border-borda text-suave" : "border-destaque/50 bg-destaque/10 text-destaque"
        }`}
      >
        {!selo.novo && <span aria-hidden="true">★</span>}
        {texto}
      </span>
      {experiencia && <span className="text-suave">{experiencia}</span>}
    </div>
  );
}
