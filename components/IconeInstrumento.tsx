// Desenhos dos instrumentos: traço branco, minimalista.
// Os instrumentos compridos são desenhados em pé e girados para ficar na
// diagonal (de baixo à esquerda para cima à direita). Os "redondos"
// (bateria, piano, sanfona...) ficam quase retos para continuar legíveis.

const DESENHOS: Record<string, { giro: number; svg: string }> = {
  "Voz": { giro: 45, svg: "<rect x=\"18\" y=\"4\" width=\"12\" height=\"15\" rx=\"6\"/><path d=\"M18.4 10h11.2M18.4 13.5h11.2\"/> <path d=\"M18.5 19.5h11\"/><path d=\"M20 19.5l2 20h4l2-20\"/><path d=\"M22.3 39.5l.4 3.5h2.6l.4-3.5\"/>" },
  "Violão": { giro: 45, svg: "<path d=\"M24 24.5C19.5 24.5 17.8 27.5 18.8 30.2C15.8 31.8 14.8 35.6 16.6 39.2C18.6 43.4 29.4 43.4 31.4 39.2C33.2 35.6 32.2 31.8 29.2 30.2C30.2 27.5 28.5 24.5 24 24.5Z\"/> <circle cx=\"24\" cy=\"33\" r=\"2.6\"/><path d=\"M22.7 24.6V8.5M25.3 24.6V8.5M21.5 39.2h5\"/> <path d=\"M21.8 8.5h4.4l.3-5.5h-5z\"/><path d=\"M21.5 4.6h-1.3M21.6 7h-1.3M26.5 4.6h1.3M26.4 7h1.3\"/>" },
  "Guitarra": { giro: 45, svg: "<path d=\"M22.6 25.5C21.6 23 18.2 22.2 17.3 24.6C16.6 26.6 18.8 28.4 17.6 30.6C15.4 33.6 14.9 38.9 18.1 41.6C21.5 44.4 28.7 44 31.4 40.8C33.8 38 32.6 34.6 30.8 32.6C29.6 31.2 30.8 29.6 31.6 28C32.7 25.8 31.1 23.4 28.7 24.2C27.2 24.7 26.2 25.8 25.4 26.2\"/> <path d=\"M22.6 25.5V8M25.4 26.2V8\"/><path d=\"M22.6 8l-.9-5.6c1.8-1 4.8-.7 5.8.6L25.4 8\"/> <path d=\"M21.2 31.6h5.6M21.2 35h5.6M21.4 38.4h5.2\"/><circle cx=\"28.7\" cy=\"39.4\" r=\".9\"/>" },
  "Baixo": { giro: 45, svg: "<path d=\"M22.6 28C21.4 25.6 17.9 25.2 17.1 27.6C16.5 29.3 18.4 30.6 17.3 32.7C15.2 35.6 15 40.3 18.1 42.8C21.4 45.3 28.7 44.9 31.4 41.8C33.7 39.1 32.5 35.9 30.8 33.9C29.6 32.5 30.8 31 31.6 29.4C32.6 27.4 31 25.5 28.8 26.3C27.4 26.8 26.3 27.9 25.4 28.4\"/> <path d=\"M22.6 28V7M25.4 28.4V7\"/><path d=\"M22.6 7l-.7-6c1.5-.6 3.8-.3 4.2 1.2L25.4 7\"/> <path d=\"M21.8 1.8h-1.8M21.9 3.4h-1.8M22 5h-1.8M22.2 6.6h-1.8\"/><path d=\"M21 34.5h6M21.3 39.2h5.4\"/>" },
  "Bateria": { giro: 0, svg: "<circle cx=\"24\" cy=\"34\" r=\"8.5\"/><circle cx=\"24\" cy=\"34\" r=\"2\"/> <ellipse cx=\"24\" cy=\"18.5\" rx=\"5.5\" ry=\"2\"/><path d=\"M18.5 18.5v4.2c0 1.1 2.5 2 5.5 2s5.5-.9 5.5-2v-4.2\"/> <ellipse cx=\"9.5\" cy=\"27\" rx=\"5\" ry=\"1.8\"/><path d=\"M4.5 27v2.8c0 1 2.2 1.8 5 1.8s5-.8 5-1.8V27M9.5 31.6l-3 10.4M9.5 31.6l3 10.4\"/> <path d=\"M33 13.2l12-2.6M39 12v30M36 42h6\"/><path d=\"M20 42.5h8\"/>" },
  "Percussão": { giro: -20, svg: "<ellipse cx=\"24\" cy=\"24\" rx=\"16\" ry=\"16\"/><ellipse cx=\"24\" cy=\"24\" rx=\"12.6\" ry=\"12.6\"/> <path d=\"M22.4 8.2h3.2M22.4 39.8h3.2M8.2 22.4v3.2M39.8 22.4v3.2M12.4 12.4l2.2 2.2M33.4 33.4l2.2 2.2M35.6 12.4l-2.2 2.2M14.6 33.4l-2.2 2.2\"/>" },
  "Teclado": { giro: -12, svg: "<rect x=\"3\" y=\"17\" width=\"42\" height=\"13\" rx=\"2\"/><path d=\"M3 21h42\"/> <path d=\"M9 21v9M15 21v9M21 21v9M27 21v9M33 21v9M39 21v9\"/> <path d=\"M12 21v5M18 21v5M30 21v5M36 21v5\" stroke-width=\"2.6\"/><circle cx=\"8\" cy=\"19\" r=\".5\"/><circle cx=\"11\" cy=\"19\" r=\".5\"/>" },
  "Piano": { giro: 0, svg: "<path d=\"M5 24H23C29 24 31 18.5 37.5 18.5C41.5 18.5 43 21.5 43 24.5V28.5H5Z\"/> <path d=\"M5 24L29 10.5M23 24l-1-9\"/><path d=\"M5 28.5h18\"/><path d=\"M8 28.5v11M40 28.5v11M24 28.5v8\"/><path d=\"M21.5 38.5h5\"/>" },
  "Sanfona": { giro: -10, svg: "<rect x=\"4\" y=\"12\" width=\"9\" height=\"24\" rx=\"2\"/><rect x=\"35\" y=\"12\" width=\"9\" height=\"24\" rx=\"2\"/> <path d=\"M13 13l3.7 2.2L20.4 13l3.6 2.2L27.6 13l3.7 2.2L35 13M13 35l3.7-2.2L20.4 35l3.6-2.2 3.6 2.2 3.7-2.2L35 35\"/> <path d=\"M16.7 15.2v17.6M24 15.2v17.6M31.3 15.2v17.6\"/><path d=\"M38 16h3M38 20h3M38 24h3M38 28h3M38 32h3\"/> <circle cx=\"8.5\" cy=\"18\" r=\".6\"/><circle cx=\"8.5\" cy=\"23\" r=\".6\"/><circle cx=\"8.5\" cy=\"28\" r=\".6\"/>" },
  "Cavaquinho": { giro: 45, svg: "<g transform=\"translate(24 26) scale(.8) translate(-24 -24)\"><path d=\"M24 24.5C19.5 24.5 17.8 27.5 18.8 30.2C15.8 31.8 14.8 35.6 16.6 39.2C18.6 43.4 29.4 43.4 31.4 39.2C33.2 35.6 32.2 31.8 29.2 30.2C30.2 27.5 28.5 24.5 24 24.5Z\"/> <circle cx=\"24\" cy=\"33\" r=\"2.6\"/><path d=\"M22.7 24.6V8.5M25.3 24.6V8.5M21.5 39.2h5\"/> <path d=\"M21.8 8.5h4.4l.3-5.5h-5z\"/><path d=\"M21.5 4.6h-1.3M21.6 7h-1.3M26.5 4.6h1.3M26.4 7h1.3\"/></g>" },
  "Viola caipira": { giro: 45, svg: "<path d=\"M24 24.5C20 24.5 18.4 27.3 19.6 29.8C16 31.4 15 35.4 16.8 39C18.8 43.3 29.2 43.3 31.2 39C33 35.4 32 31.4 28.4 29.8C29.6 27.3 28 24.5 24 24.5Z\"/> <circle cx=\"24\" cy=\"33\" r=\"2.4\"/><circle cx=\"24\" cy=\"33\" r=\"3.6\" stroke-width=\"1\"/><path d=\"M22.7 24.6V9M25.3 24.6V9M21.5 39.4h5\"/> <path d=\"M21.3 9h5.4l.6-7.5h-6.6z\"/><path d=\"M20.9 2.8h-1.3M21 4.6h-1.3M21.1 6.4h-1.3M21.2 8.1h-1.3M27.1 2.8h1.3M27 4.6h1.3M26.9 6.4h1.3M26.8 8.1h1.3\"/>" },
  "Saxofone": { giro: 0, svg: "<path d=\"M13 4.5l3.5 1.8c2.8 1.5 4.5 3.6 4.5 6.7v19.5c0 6.5 4.3 10 8.8 8.6 3.4-1.1 4.6-4.4 4-7.4\"/> <path d=\"M32.5 32.8l5.6-6.4c1.4 1.5 2.6 2.8 3.4 4.2l-6.8 3.1\"/> <circle cx=\"24\" cy=\"16\" r=\"1.2\"/><circle cx=\"24\" cy=\"21\" r=\"1.2\"/><circle cx=\"24\" cy=\"26\" r=\"1.2\"/><circle cx=\"24\" cy=\"31\" r=\"1.2\"/>" },
  "Trompete": { giro: -45, svg: "<path d=\"M4.5 19.8v3.4M4.5 21.5h25\"/><path d=\"M29.5 19.6C33.5 19.6 37.5 17.4 43 15.6V27.4C37.5 25.6 33.5 23.4 29.5 23.4Z\"/> <path d=\"M10.5 21.5c0 7 1.5 8 4 8h12c2 0 3-1.5 3-4\"/><rect x=\"14.2\" y=\"14.5\" width=\"3\" height=\"10\" rx=\"1\"/><rect x=\"19.2\" y=\"14.5\" width=\"3\" height=\"10\" rx=\"1\"/><rect x=\"24.2\" y=\"14.5\" width=\"3\" height=\"10\" rx=\"1\"/>" },
  "Trombone": { giro: -45, svg: "<path d=\"M8 16h22\"/><path d=\"M30 14.5L43 9.5v13l-13-5\"/><path d=\"M8 16c-3.5 0-3.5 10 0 10h32\"/><path d=\"M12 31h28\"/><path d=\"M40 26c2.6 0 2.6 5 0 5\"/><path d=\"M12 31H6.5M6.5 29.8v2.4\"/><path d=\"M16 16v10M33 26v5\"/>" },
  "Flauta": { giro: -45, svg: "<rect x=\"3\" y=\"21\" width=\"42\" height=\"6\" rx=\"3\"/><circle cx=\"9\" cy=\"24\" r=\"1.1\"/> <circle cx=\"19\" cy=\"24\" r=\"1.3\"/><circle cx=\"24\" cy=\"24\" r=\"1.3\"/><circle cx=\"29\" cy=\"24\" r=\"1.3\"/><circle cx=\"35\" cy=\"24\" r=\"1.3\"/><path d=\"M40 21v6\"/>" },
  "Violino": { giro: 45, svg: "<path d=\"M24 22C20.6 22 19.2 24 19.8 26.4C18 27.5 18 30 19.6 31.2C17.8 32.4 17 35.8 18.6 38.6C20.2 41.4 27.8 41.4 29.4 38.6C31 35.8 30.2 32.4 28.4 31.2C30 30 30 27.5 28.2 26.4C28.8 24 27.4 22 24 22Z\"/> <path d=\"M21.4 30.6c.9 1.5-.5 3.1.4 4.6M26.6 30.6c-.9 1.5.5 3.1-.4 4.6\"/><path d=\"M23.1 22V9.5M24.9 22V9.5M22.6 37.5h2.8\"/> <path d=\"M23.1 9.5c-1.8-.3-2.6-2-2-3.6.7-1.7 3-2 4.1-.8 1 1.1.3 2.6-.9 2.6\"/><path d=\"M7 27.5h34\" stroke-width=\"1.4\"/><path d=\"M7 27.5v-1.6M41 27.5l-1.2-1.4\" stroke-width=\"1.4\"/>" },
  "Backing vocal": { giro: 45, svg: "<g transform=\"translate(-5 2) scale(.82) translate(5 4)\"><rect x=\"18\" y=\"4\" width=\"12\" height=\"15\" rx=\"6\"/><path d=\"M18.5 19.5h11M20 19.5l2 20h4l2-20\"/></g> <g transform=\"translate(9 6) scale(.82) translate(2 2)\"><rect x=\"18\" y=\"4\" width=\"12\" height=\"15\" rx=\"6\"/><path d=\"M18.5 19.5h11M20 19.5l2 20h4l2-20\"/></g>" },
  "DJ": { giro: -12, svg: "<rect x=\"3\" y=\"9\" width=\"42\" height=\"30\" rx=\"3\"/><circle cx=\"20\" cy=\"24\" r=\"11\"/><circle cx=\"20\" cy=\"24\" r=\"6.5\" stroke-width=\"1\"/><circle cx=\"20\" cy=\"24\" r=\"1.6\"/> <path d=\"M39 13.5v9l-6 6.5\"/><circle cx=\"39\" cy=\"13.5\" r=\"1.6\"/><path d=\"M40 31v4\"/>" },
};

// Nota musical, para instrumento que ainda não tem desenho
const PADRAO = {
  giro: 0,
  svg: '<path d="M20 34V10l16-4v24"/><circle cx="15.5" cy="34.5" r="4.5"/><circle cx="31.5" cy="30.5" r="4.5"/>',
};

export function IconeInstrumento({ nome, className = "h-12 w-12" }: { nome: string; className?: string }) {
  const desenho = DESENHOS[nome] ?? PADRAO;
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {/* Desenhos fixos, escritos à mão (não vêm do usuário) */}
      <g transform={`rotate(${desenho.giro} 24 24)`} dangerouslySetInnerHTML={{ __html: desenho.svg }} />
    </svg>
  );
}
