import { listarCidades, obterMeuPerfil } from "@/lib/dados";
import { ehDataValida, hojeSP } from "@/lib/datas";
import { FormularioEvento } from "../FormularioEvento";

// NOVO SHOW — /agenda/novo?data=2026-12-19
export default async function NovoShow({ searchParams }: PageProps<"/agenda/novo">) {
  const params = await searchParams;
  const dataParam = typeof params.data === "string" ? params.data : null;
  const data = ehDataValida(dataParam) ? dataParam : hojeSP();

  const [perfil, cidades] = await Promise.all([obterMeuPerfil(), listarCidades()]);

  return (
    <>
      <h1 className="text-3xl font-bold">Novo show</h1>
      <div className="mt-6">
        <FormularioEvento
          evento={null}
          dataInicial={data}
          cidadeInicial={perfil.cidade_id}
          cidades={cidades}
        />
      </div>
    </>
  );
}
