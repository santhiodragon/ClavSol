import Link from "next/link";
import { BotaoGoogle } from "@/components/BotaoGoogle";
import { Logo } from "@/components/Logo";

// Página de entrada (quem não está logado cai aqui)
export default async function Entrar({ searchParams }: PageProps<"/entrar">) {
  const params = await searchParams;
  const mensagem =
    params.erro === "login"
      ? "O login não foi concluído. Tente de novo."
      : params.conta === "excluida"
        ? "Sua conta e seus dados foram excluídos."
        : null;

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-6 pb-10 pt-16">
      <div className="flex-1">
        <Logo className="-ml-[0.18em] items-start text-[40px]" />
        <h1 className="mt-10 text-4xl font-bold leading-tight">
          O batera furou?
          <br />
          Ache outro em 30 segundos.
        </h1>
        <p className="mt-5 text-lg leading-relaxed text-suave">
          Sua agenda de shows organizada, e os músicos da região mostrando quem está livre em
          cada data. De graça.
        </p>

        <ul className="mt-10 space-y-4 text-base">
          <Item>Marque seus shows e veja o mês inteiro de relance.</Item>
          <Item>Procure por instrumento, data e distância.</Item>
          <Item>Chame no WhatsApp com a mensagem já escrita.</Item>
        </ul>
      </div>

      <div className="mt-12">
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

function Item({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <span aria-hidden="true" className="mt-2 h-2 w-2 shrink-0 rounded-full bg-destaque" />
      <span>{children}</span>
    </li>
  );
}
