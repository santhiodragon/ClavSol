import { notFound } from "next/navigation";
import { BotaoConfirmar } from "@/components/BotaoConfirmar";
import { listarCidades, obterEvento } from "@/lib/dados";
import { excluirEvento } from "../../actions";
import { FormularioEvento } from "../../FormularioEvento";

// EDITAR SHOW — /agenda/evento/<id>
export default async function EditarShow({ params }: PageProps<"/agenda/evento/[id]">) {
  const { id } = await params;
  const [evento, cidades] = await Promise.all([obterEvento(id), listarCidades()]);
  if (!evento) notFound();

  return (
    <>
      <h1 className="text-3xl font-bold">Editar show</h1>
      {evento.serie_id && (
        <p className="mt-2 text-sm text-suave">Este show se repete. O que você mudar aqui vale só para este dia.</p>
      )}
      <div className="mt-6">
        <FormularioEvento evento={evento} dataInicial={evento.data} cidadeInicial={null} cidades={cidades} />
      </div>

      <form action={excluirEvento} className="mt-10 border-t border-borda pt-6">
        <input type="hidden" name="id" value={evento.id} />
        <input type="hidden" name="data" value={evento.data} />
        <BotaoConfirmar
          pergunta="Excluir este show? Não dá para desfazer."
          className="w-full rounded-2xl border border-perigo/50 px-5 py-4 text-base font-medium text-perigo hover:bg-perigo/10"
        >
          Excluir show
        </BotaoConfirmar>
        <p className="mt-2 text-center text-xs text-suave">
          Se o show só foi desmarcado, prefira a situação &quot;Cancelado&quot; para manter o histórico.
        </p>
      </form>

      {/* Show que faz parte de uma série ("repetir") */}
      {evento.serie_id && (
        <form action={excluirEvento} className="mt-3">
          <input type="hidden" name="id" value={evento.id} />
          <input type="hidden" name="data" value={evento.data} />
          <input type="hidden" name="serie" value={evento.serie_id} />
          <BotaoConfirmar
            pergunta="Excluir este show e todos os próximos desta série? Não dá para desfazer."
            className="w-full rounded-2xl border border-perigo/30 px-5 py-3 text-sm text-perigo hover:bg-perigo/10"
          >
            Excluir este e os próximos da série
          </BotaoConfirmar>
        </form>
      )}
    </>
  );
}
