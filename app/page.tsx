import { redirect } from "next/navigation";

// A raiz do site leva para a agenda.
// Quem não está logado é mandado para /entrar pelo proxy.ts.
export default function Inicio() {
  redirect("/agenda");
}
