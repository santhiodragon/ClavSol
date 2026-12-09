// Cliente Supabase para usar NO SERVIDOR (páginas, ações e rotas).
// Lê e grava a sessão do usuário nos cookies.
import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { supabaseConfig } from "@/lib/env";

export async function criarClienteServidor() {
  const { url, chavePublica } = supabaseConfig();
  const cookieStore = await cookies();

  return createServerClient(url, chavePublica, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesParaGravar) {
        try {
          cookiesParaGravar.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // Páginas (Server Components) não podem gravar cookies.
          // Tudo bem: o proxy.ts renova a sessão a cada navegação.
        }
      },
    },
  });
}
