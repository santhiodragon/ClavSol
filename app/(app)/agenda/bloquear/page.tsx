import { ehDataValida, hojeSP } from "@/lib/datas";
import { FormularioBloqueio } from "../FormularioBloqueio";

// BLOQUEAR DIAS — /agenda/bloquear?data=2026-12-24
export default async function Bloquear({ searchParams }: PageProps<"/agenda/bloquear">) {
  const params = await searchParams;
  const dataParam = typeof params.data === "string" ? params.data : null;
  const data = ehDataValida(dataParam) ? dataParam : hojeSP();

  return (
    <>
      <h1 className="text-3xl font-bold">Bloquear dias</h1>
      <p className="mt-2 leading-relaxed text-suave">
        Nesses dias você não aparece nas buscas. Use para viagem, folga ou quando não quer pegar
        freela.
      </p>
      <div className="mt-6">
        <FormularioBloqueio dataInicial={data} />
      </div>
    </>
  );
}
