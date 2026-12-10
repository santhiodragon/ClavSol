// Logo "Tá Livre?": o nome sobre um pentagrama sutil (5 linhas, 4 espaços),
// com o ponto de interrogação feito de uma clave de sol de ponta-cabeça
// (a mesma do ícone do app; o espiral fica na linha do Sol da pauta).
// Estática; a animação de abertura fica no componente Abertura.

import { CLAVE_CAIXA, CLAVE_CAMINHO, CLAVE_PONTO } from "@/lib/claveGlifo";

export function Logo({ className = "", slogan = true }: { className?: string; slogan?: boolean }) {
  return (
    <div className={`logo ${className}`} role="img" aria-label="Tá Livre? O melhor amigo do músico">
      <div className="logo-marca" aria-hidden="true">
        <div className="logo-pauta">
          <span />
          <span />
          <span />
          <span />
          <span />
        </div>
        <span className="logo-palavra">Tá Livre</span>
        {/* "?" = clave de sol de ponta-cabeça (a mesma do ícone do app) */}
        <svg className="logo-clave" viewBox={CLAVE_CAIXA} fill="currentColor">
          <path className="traco" d={CLAVE_CAMINHO} />
          <circle className="ponto" cx={CLAVE_PONTO.cx} cy={CLAVE_PONTO.cy} r={CLAVE_PONTO.r} />
        </svg>
      </div>
      {slogan && (
        <p className="logo-slogan" aria-hidden="true">
          o melhor amigo do músico
        </p>
      )}
    </div>
  );
}
