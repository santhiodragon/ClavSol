import Link from "next/link";
import { BotaoGoogle } from "@/components/BotaoGoogle";
import { Logo } from "@/components/Logo";

// Página de entrada (quem não está logado cai aqui). Minimalista: a logo,
// uma frase e o botão.
export default async function Entrar({ searchParams }: PageProps<"/entrar">) {
  const params = await searchParams;
  const convidado = typeof params.convite === "string" && /^[0-9a-f]{8}$/.test(params.convite);
  const mensagem =
    params.erro === "login"
      ? "O login não foi concluído. Tente de novo."
      : params.conta === "excluida"
        ? "Sua conta e seus dados foram excluídos."
        : null;

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-6 pb-10">
      {/* Espaço de cima um pouco menor que o de baixo: a logo fica um
          pouquinho acima do centro; os ícones ficam no espaço de baixo */}
      <div className="flex-[0.8]" />
      <div className="flex flex-col items-center text-center">
        <h1 className="sr-only">Tá Livre? — o melhor amigo do músico</h1>
        <Logo className="text-[clamp(44px,15vw,60px)]" />
        <p className="mt-10 text-lg leading-snug">
          O batera furou?
          <br />
          <span className="text-suave">Ache outro em 30 segundos.</span>
        </p>
      </div>

      {/* O que o app faz, em 3 ícones */}
      <div className="flex flex-1 items-center py-8">
        <ul className="grid w-full grid-cols-3 gap-3 text-center">
          <Recurso titulo="Controle suas datas">
            <rect x="8" y="11" width="32" height="29" rx="5" />
            <path d="M8 19h32M16 7v8M32 7v8" />
            <path d="M18 29l4 4 8-8" />
          </Recurso>
          <Recurso titulo="Ache substitutos">
            <circle cx="21" cy="21" r="12" />
            <path d="M30 30l10 10" />
            <path d="M23 15v10.5" />
            <ellipse cx="20.2" cy="26" rx="3" ry="2.3" transform="rotate(-20 20.2 26)" />
            <path d="M23 15c2 1.2 3.4 2.2 3.4 4.3" />
          </Recurso>
          <Recurso titulo="Chame no WhatsApp">
            <path d="M24 8c-9 0-16 6.3-16 14.5 0 4.4 2 8.2 5.3 10.9L12 41l8.4-4.3c1.2.3 2.4.4 3.6.4 9 0 16-6.4 16-14.6S33 8 24 8z" />
            <path d="M17 22.5h.01M24 22.5h.01M31 22.5h.01" strokeWidth="3.2" />
          </Recurso>
        </ul>
      </div>

      <div>
        {mensagem && (
          <p role="status" className="mb-4 rounded-xl border border-borda bg-cartao p-3 text-center text-sm">
            {mensagem}
          </p>
        )}
        {convidado && !mensagem && (
          <p className="mb-3 text-center text-sm text-destaque">🎸 Um amigo músico te chamou pra cá</p>
        )}
        <BotaoGoogle />
        <p className="mt-4 text-center text-xs leading-relaxed text-suave">
          Ao entrar, você concorda com os{" "}
          <Link href="/privacidade" className="underline underline-offset-2">
            Termos e a Política de Privacidade
          </Link>
          .
        </p>
      </div>
    </main>
  );
}

// Um recurso do app: ícone em linha (igual aos dos instrumentos) e o nome embaixo
function Recurso({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <li className="flex flex-col items-center gap-2.5">
      <span className="flex h-16 w-16 items-center justify-center rounded-2xl border border-borda bg-cartao">
        <svg
          viewBox="0 0 48 48"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className="h-9 w-9"
        >
          {children}
        </svg>
      </span>
      <span className="text-sm leading-tight text-suave">{titulo}</span>
    </li>
  );
}
