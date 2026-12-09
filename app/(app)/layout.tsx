import { redirect } from "next/navigation";
import { BarraNavegacao } from "@/components/BarraNavegacao";
import { obterMeuPerfil } from "@/lib/dados";

// Moldura das telas do app (Agenda, Buscar, Perfil).
// Quem ainda não terminou o cadastro inicial é mandado para /onboarding.
export default async function LayoutApp({ children }: LayoutProps<"/">) {
  const perfil = await obterMeuPerfil();
  if (!perfil.onboarding_completo) redirect("/onboarding");

  return (
    <>
      <main className="mx-auto min-h-dvh max-w-md px-5 pb-28 pt-8">{children}</main>
      <BarraNavegacao />
    </>
  );
}
