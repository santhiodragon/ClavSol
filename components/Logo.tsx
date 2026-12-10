// Logo "Tá Livre": o nome dentro de um pentagrama sutil, com o ponto de
// interrogação desenhado como uma clave de sol de ponta-cabeça.
// Sem animação por padrão; dentro de .anima/.fechando (Abertura) ela anima.

// Cada letra entra de uma "altura" diferente, como notas na pauta
const LETRAS: [string, string][] = [
  ["T", "-0.55em"],
  ["á", "0.35em"],
  [" ", "0"],
  ["L", "-0.3em"],
  ["i", "0.45em"],
  ["v", "-0.4em"],
  ["r", "0.25em"],
  ["e", "-0.2em"],
];

export function Logo({ className = "", slogan = true }: { className?: string; slogan?: boolean }) {
  return (
    <div className={`logo ${className}`} role="img" aria-label="Tá Livre? O melhor amigo do músico">
      <div className="logo-marca" aria-hidden="true">
        {/* Pentagrama: 5 linhas e 4 espaços */}
        <div className="logo-pauta">
          <span />
          <span />
          <span />
          <span />
          <span />
        </div>
        <span className="logo-letras">
          {LETRAS.map(([letra, de], i) => (
            <span key={i} style={{ "--i": i, "--de": de } as React.CSSProperties}>
              {letra}
            </span>
          ))}
        </span>
        {/* "?" em forma de clave de sol invertida */}
        <svg
          className="logo-clave"
          viewBox="0 0 40 100"
          fill="none"
          stroke="currentColor"
          strokeWidth="4.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle className="onda" cx="21" cy="84" r="5.4" strokeWidth="1.5" />
          <circle className="bola" cx="10" cy="16" r="4.6" fill="currentColor" stroke="none" />
          <path
            className="traco"
            pathLength={1}
            d="M10 16 C9 7 17 2 24 3 C32 4 36 11 34 18 C32 25 25 28 23 34 L21 68"
          />
          <path
            className="traco"
            pathLength={1}
            d="M21.5 47 C26 45 30 48 29.5 53 C29 58 22 60 18 57 C13 53 14 44 20 41 C27 38 35 42 35 50 C35 57 30 62 24 63"
          />
          <circle className="ponto" cx="21" cy="84" r="5.4" fill="currentColor" stroke="none" />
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
