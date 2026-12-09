// Cliente Supabase para usar NO SERVIDOR (páginas, ações e rotas).
// Lê e grava a sessão do usuário nos cookies.
import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { supabaseConfig } from "@/lib/env";

export async function criarClienteServidor() {
  // Ler os cookies primeiro marca a página como "gerada na hora" (nunca
  // pré-gerada no build). Assim, mesmo sem as chaves configuradas, o build
  // passa e o erro só aparece ao abrir a página, com a mensagem clara.
  const cookieStore = await cookies();
  const { url, chavePublica } = supabaseConfig();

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
