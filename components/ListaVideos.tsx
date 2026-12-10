import { nomePlataforma } from "@/lib/experiencia";

// Vídeos tocando, cada um como link que abre no app/site do vídeo
// (usado no perfil público e no meu perfil)
export function ListaVideos({ videos }: { videos: string[] }) {
  if (videos.length === 0) return null;
  return (
    <section className="mt-3 rounded-2xl border border-borda bg-cartao">
      <h2 className="px-5 pt-4 text-sm text-suave">Vídeos tocando</h2>
      <ul className="divide-y divide-borda">
        {videos.map((link, i) => (
          <li key={link}>
            <a
              href={link}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-fundo/40"
            >
              <span className="flex items-center gap-3">
                <span aria-hidden="true" className="flex h-8 w-8 items-center justify-center rounded-full bg-destaque/15 text-destaque">
                  ▶
                </span>
                <span className="font-medium">
                  Vídeo {i + 1} <span className="font-normal text-suave">· {nomePlataforma(link)}</span>
                </span>
              </span>
              <span aria-hidden="true" className="text-xl text-suave">
                ↗
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
