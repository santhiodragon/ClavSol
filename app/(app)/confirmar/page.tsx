import Link from "next/link";
import { BotaoVoltar } from "@/components/BotaoVoltar";
import { contatosPendentes } from "@/lib/dados";
import { ListaDeuCerto } from "./ListaDeuCerto";

// "DEU CERTO?" — confirmar os trabalhos fechados pelo app.
// Só conta no perfil quando os dois lados confirmam.
export default async function Confirmar() {
  const contatos = await contatosPendentes();

  return (
    <>
      <BotaoVoltar reserva="/agenda">← Voltar</BotaoVoltar>
      <h1 className="mt-4 text-3xl font-bold">Deu certo?</h1>
      <p className="mt-2 text-sm leading-relaxed text-suave">
        Trabalho confirmado pelos dois lados vira um selo no perfil de vocês. É o que faz os outros músicos confiarem
        em quem nunca viram.
      </p>

      {contatos.length > 0 ? (
        <ListaDeuCerto contatos={contatos} />
      ) : (
        <div className="mt-10 text-center">
          <p className="text-4xl" aria-hidden="true">
            ✅
          </p>
          <p className="mt-3 font-semibold">Tudo confirmado por aqui</p>
          <p className="mt-1 text-sm text-suave">Quando você chamar alguém pelo app, a pergunta aparece no dia seguinte.</p>
          <Link href="/agenda" className="mt-6 inline-block text-sm font-medium text-destaque underline-offset-4 hover:underline">
            Voltar para a agenda
          </Link>
        </div>
      )}
    </>
  );
}
