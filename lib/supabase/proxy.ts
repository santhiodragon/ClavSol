// Roda antes de cada página: renova a sessão do usuário e
// manda para /entrar quem tentar abrir uma página fechada sem login.
import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { supabaseConfig } from "@/lib/env";

// Páginas que qualquer pessoa pode abrir sem estar logada
const ROTAS_PUBLICAS = ["/entrar", "/auth", "/privacidade"];

function ehPublica(caminho: string) {
  return ROTAS_PUBLICAS.some((rota) => caminho === rota || caminho.startsWith(`${rota}/`));
}

export async function atualizarSessao(request: NextRequest) {
  const { url, chavePublica } = supabaseConfig();
  let resposta = NextResponse.next({ request });

  const supabase = createServerClient(url, chavePublica, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesParaGravar, cabecalhos) {
        cookiesParaGravar.forEach(({ name, value }) => request.cookies.set(name, value));
        resposta = NextResponse.next({ request });
        cookiesParaGravar.forEach(({ name, value, options }) =>
          resposta.cookies.set(name, value, options),
        );
        // Impede que a resposta com a sessão fique em cache para outra pessoa
        Object.entries(cabecalhos ?? {}).forEach(([chave, valor]) =>
          resposta.headers.set(chave, valor),
        );
      },
    },
  });

  // getUser() confere a sessão com o Supabase (seguro contra cookie falso)
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const caminho = request.nextUrl.pathname;

  // Sem login tentando abrir página fechada → vai para /entrar
  if (!user && !ehPublica(caminho)) {
    return redirecionar(request, resposta, "/entrar");
  }

  // Já logado abrindo /entrar → vai direto para a agenda
  if (user && caminho === "/entrar") {
    return redirecionar(request, resposta, "/agenda");
  }

  return resposta;
}

// Redireciona sem perder os cookies de sessão recém-renovados
function redirecionar(request: NextRequest, resposta: NextResponse, destino: string) {
  const urlDestino = request.nextUrl.clone();
  urlDestino.pathname = destino;
  urlDestino.search = "";
  const redirecionamento = NextResponse.redirect(urlDestino);
  resposta.cookies.getAll().forEach((cookie) => redirecionamento.cookies.set(cookie));
  return redirecionamento;
}
