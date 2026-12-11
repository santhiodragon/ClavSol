import { CapaYouTube } from "@/components/CapaYouTube";
import { IconeInstagram } from "@/components/IconeInstagram";
import { nomePlataforma } from "@/lib/experiencia";

// "Vídeos tocando": cartões em pé (estilo Reels) que passam para o lado.
// Cada cartão abre o vídeo no app/site dele. Vídeo do YouTube mostra a
// capa de verdade; os outros (o Instagram não libera a capa) mostram
// barrinhas de som no lugar. Usado no perfil público e no meu perfil.

// Pega o código do vídeo do YouTube (watch?v=, youtu.be/, shorts/, embed/, live/)
function codigoYouTube(link: string): string | null {
  try {
    const url = new URL(link);
    const host = url.hostname.replace(/^www\.|^m\./, "");
    let codigo: string | null = null;
    if (host === "youtu.be") codigo = url.pathname.slice(1);
    else if (host.endsWith("youtube.com")) {
      codigo = url.searchParams.get("v") ?? url.pathname.match(/^\/(?:shorts|embed|live)\/([^/?]+)/)?.[1] ?? null;
    }
    return codigo && /^[\w-]{11}$/.test(codigo) ? codigo : null;
  } catch {
    return null;
  }
}

function IconePlataforma({ plataforma, className }: { plataforma: string; className: string }) {
  if (plataforma === "Instagram") return <IconeInstagram className={className} />;
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true" className={className}>
      <rect x="2.5" y="5" width="19" height="14" rx="4" />
      <path d="M10 9.2v5.6l4.8-2.8z" fill="currentColor" stroke="none" />
    </svg>
  );
}

// Barrinhas de equalizador (o "desenho" do som). Mudam um pouco de vídeo
// para vídeo, para os cartões não ficarem iguais.
const ALTURAS = [30, 55, 80, 45, 95, 60, 35, 70, 50, 85, 40, 65, 30, 50, 75, 40, 90, 55, 35, 60];
function Ondas({ deslocamento }: { deslocamento: number }) {
  return (
    <span aria-hidden="true" className="absolute inset-x-3 bottom-11 flex h-12 items-end justify-between">
      {ALTURAS.map((_, i) => (
        <span
          key={i}
          className="w-[3px] rounded-full bg-destaque/35"
          style={{ height: `${ALTURAS[(i + deslocamento * 7) % ALTURAS.length]}%` }}
        />
      ))}
    </span>
  );
}

export function ListaVideos({ videos }: { videos: string[] }) {
  if (videos.length === 0) return null;
  return (
    <section className="mt-3 rounded-2xl border border-borda bg-cartao py-4">
      <h2 className="px-5 text-sm text-suave">Vídeos tocando</h2>
      {/* Rola para o lado (o arrasto aqui não troca de aba) */}
      <ul className="mt-3 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-5 px-5 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {videos.map((link, i) => {
          const plataforma = nomePlataforma(link);
          const youtube = codigoYouTube(link);
          return (
            <li key={link} className="shrink-0 snap-start">
              <a
                href={link}
                target="_blank"
                rel="noopener noreferrer nofollow"
                aria-label={`Vídeo ${i + 1}: assistir no ${plataforma}`}
                className="group relative flex h-44 w-32 flex-col justify-between overflow-hidden rounded-2xl border border-destaque/25 bg-gradient-to-b from-[#3a2a12] via-[#1f1810] to-[#120e0a] p-3 active:scale-[0.97] motion-safe:transition-transform"
              >
                {youtube ? (
                  // Capa do YouTube (sem cookies, sem o player); se falhar, barrinhas
                  <CapaYouTube codigo={youtube} reserva={<Ondas deslocamento={i} />} />
                ) : (
                  <Ondas deslocamento={i} />
                )}

                <span className="relative flex h-7 w-7 items-center justify-center rounded-lg bg-black/45 text-texto">
                  <IconePlataforma plataforma={plataforma} className="h-4 w-4" />
                </span>
                <span className="absolute left-1/2 top-1/2 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-destaque text-sobre-destaque shadow-lg shadow-black/40 group-hover:bg-destaque-forte">
                  <svg viewBox="0 0 24 24" aria-hidden="true" className="ml-0.5 h-5 w-5">
                    <path d="M8 5.5v13l10.5-6.5z" fill="currentColor" />
                  </svg>
                </span>
                <span className="relative text-sm font-semibold drop-shadow">Vídeo {i + 1}</span>
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
