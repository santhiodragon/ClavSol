import Link from "next/link";
import { BotaoGoogle } from "@/components/BotaoGoogle";
import { Logo } from "@/components/Logo";

// Página de entrada (quem não está logado cai aqui). Minimalista: a logo,
// uma frase e o botão.
export default async function Entrar({ searchParams }: PageProps<"/entrar">) {
  const params = await searchParams;
  const mensagem =
    params.erro === "login"
      ? "O login não foi concluído. Tente de novo."
      : params.conta === "excluida"
        ? "Sua conta e seus dados foram excluídos."
        : null;

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-6 pb-10">
      <div className="flex flex-1 flex-col items-center justify-center text-center">
        <h1 className="sr-only">Tá Livre? — o melhor amigo do músico</h1>
        <Logo className="text-[clamp(44px,15vw,60px)]" />
        <p className="mt-12 text-lg leading-snug">
          O batera furou?
          <br />
          <span className="text-suave">Ache outro em 30 segundos.</span>
        </p>
      </div>

      <div>
        {mensagem && (
          <p role="status" className="mb-4 rounded-xl border border-borda bg-cartao p-3 text-center text-sm">
            {mensagem}
          </p>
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
