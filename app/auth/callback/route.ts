// Volta do Google: troca o código pela sessão e leva o usuário para o app.
import { NextResponse, type NextRequest } from "next/server";
import { criarClienteServidor } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const codigo = searchParams.get("code");

  if (codigo) {
    const supabase = await criarClienteServidor();
    const { error } = await supabase.auth.exchangeCodeForSession(codigo);
    if (!error) {
      // A página da agenda manda para o cadastro inicial se ele não estiver completo
      return NextResponse.redirect(`${origin}/agenda`);
    }
  }

  return NextResponse.redirect(`${origin}/entrar?erro=login`);
}
