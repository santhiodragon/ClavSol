import { IconeInstagram } from "@/components/IconeInstagram";
import { nomePlataforma } from "@/lib/experiencia";

// "Vídeos tocando": uma linha por vídeo, com o ícone da plataforma em
// destaque, "Assistir no Instagram" e um botão de play dourado. Tocar em
// qualquer parte da linha abre o vídeo no app/site dele.
// Usado no perfil público e no meu perfil.

function IconePlataforma({ plataforma }: { plataforma: string }) {
  if (plataforma === "Instagram") return <IconeInstagram className="h-6 w-6" />;
  // Demais plataformas: tela com play (ícone genérico de vídeo)
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true" className="h-6 w-6">
      <rect x="2.5" y="5" width="19" height="14" rx="4" />
      <path d="M10 9.2v5.6l4.8-2.8z" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function ListaVideos({ videos }: { videos: string[] }) {
  if (videos.length === 0) return null;
  return (
    <section className="mt-3 rounded-2xl border border-borda bg-cartao">
      <h2 className="px-5 pt-4 text-sm text-suave">Vídeos tocando</h2>
      <ul className="mt-1 divide-y divide-borda">
        {videos.map((link, i) => {
          const plataforma = nomePlataforma(link);
          return (
            <li key={link}>
              <a
                href={link}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="group flex items-center gap-3 px-5 py-3 hover:bg-fundo/40 active:bg-fundo/60"
              >
                <span
                  aria-hidden="true"
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-destaque/30 to-destaque/5 text-destaque"
                >
                  <IconePlataforma plataforma={plataforma} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">Vídeo {i + 1}</span>
                  <span className="block truncate text-sm text-suave">
                    {plataforma === "Vídeo" ? "Assistir o vídeo" : `Assistir no ${plataforma}`}
                  </span>
                </span>
                <span
                  aria-hidden="true"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-destaque text-sobre-destaque group-hover:bg-destaque-forte motion-safe:transition-transform group-active:scale-95"
                >
                  <svg viewBox="0 0 24 24" className="ml-0.5 h-4 w-4">
                    <path d="M8 5.5v13l10.5-6.5z" fill="currentColor" />
                  </svg>
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
