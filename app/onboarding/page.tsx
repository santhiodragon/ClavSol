import { redirect } from "next/navigation";
import { listarCidades, listarInstrumentos, obterMeuPerfil } from "@/lib/dados";
import { FormularioOnboarding } from "./FormularioOnboarding";

// Cadastro inicial em 3 passos. Também serve para editar o perfil (?editar=1).
export default async function Onboarding({ searchParams }: PageProps<"/onboarding">) {
  const params = await searchParams;
  const editando = params.editar === "1";

  const [perfil, cidades, instrumentos] = await Promise.all([
    obterMeuPerfil(),
    listarCidades(),
    listarInstrumentos(),
  ]);

  // Cadastro já feito e não está editando → vai para a agenda
  if (perfil.onboarding_completo && !editando) redirect("/agenda");

  return (
    <main className="mx-auto min-h-dvh max-w-md px-6 pb-10 pt-10">
      <FormularioOnboarding
        perfil={perfil}
        cidades={cidades}
        instrumentos={instrumentos}
        editando={editando}
      />
    </main>
  );
}
