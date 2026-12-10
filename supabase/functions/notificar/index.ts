// =====================================================================
// Servidor de avisos do Tá Livre? (Supabase Edge Function "notificar")
// =====================================================================
// Ações (corpo JSON { acao: ... }):
//  - "preparar":  cria as chaves dos avisos na 1ª vez (fica no cofre do
//                 Supabase; ninguém vê). Depois disso não faz nada.
//  - "lembretes": chamada todo dia às 10h pelo agendamento do banco
//                 (exige a senha do cofre no cabeçalho x-segredo).
//  - "chamada":   chamada urgente de um músico logado → avisa quem está livre.
//  - "teste":     manda um aviso de teste só para o próprio usuário.
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2";

const SITE = "https://clav-sol.vercel.app";
const URL_SB = Deno.env.get("SUPABASE_URL")!;

// Chaves do próprio Supabase (vêm prontas no ambiente da função)
function chaveDoAmbiente(json: string, legado: string) {
  try {
    const k = JSON.parse(Deno.env.get(json) ?? "{}").default;
    if (k) return k as string;
  } catch {
    // formato antigo
  }
  return Deno.env.get(legado)!;
}
const CHAVE_SECRETA = chaveDoAmbiente("SUPABASE_SECRET_KEYS", "SUPABASE_SERVICE_ROLE_KEY");
const CHAVE_PUBLICA = chaveDoAmbiente("SUPABASE_PUBLISHABLE_KEYS", "SUPABASE_ANON_KEY");

// Cliente com poder total (só roda aqui no servidor)
const admin = createClient(URL_SB, CHAVE_SECRETA, { auth: { persistSession: false } });

type Inscricao = { perfil_id: string; endpoint: string; p256dh: string; auth: string };
type Aviso = { titulo: string; corpo: string; url: string; etiqueta: string; urgente?: boolean };

const resposta = (dados: unknown, status = 200) =>
  new Response(JSON.stringify(dados), { status, headers: { "Content-Type": "application/json" } });

// Lê (ou cria na 1ª vez) as chaves dos avisos
let chavesEmMemoria: { publica: string; privada: string } | null = null;
async function chavesVapid(criarSeFaltar = false) {
  if (chavesEmMemoria) return chavesEmMemoria;
  const { data } = await admin.rpc("chaves_push").single<{ publica: string | null; privada: string | null }>();
  if (data?.publica && data?.privada) {
    chavesEmMemoria = { publica: data.publica, privada: data.privada };
    return chavesEmMemoria;
  }
  if (!criarSeFaltar) throw new Error("chaves dos avisos ainda não foram criadas");
  const novas = webpush.generateVAPIDKeys();
  await admin.rpc("guardar_chaves_push", { p_publica: novas.publicKey, p_privada: novas.privateKey });
  chavesEmMemoria = null;
  return chavesVapid(false); // relê do cofre (vale a que ficou guardada)
}

// Manda um aviso para vários celulares. Devolve quantas PESSOAS receberam.
async function enviar(inscricoes: Inscricao[], aviso: Aviso) {
  const { publica, privada } = await chavesVapid();
  const mortas: string[] = [];
  const receberam = new Set<string>();
  await Promise.all(
    inscricoes.map(async (s) => {
      try {
        await webpush.sendNotification(
          { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          JSON.stringify(aviso),
          {
            vapidDetails: { subject: SITE, publicKey: publica, privateKey: privada },
            TTL: aviso.urgente ? 6 * 60 * 60 : 20 * 60 * 60, // validade do aviso
            urgency: aviso.urgente ? "high" : "normal",
            timeout: 10_000,
          },
        );
        receberam.add(s.perfil_id);
      } catch (erro) {
        const status = (erro as { statusCode?: number }).statusCode;
        // 404/410 = o celular desativou os avisos → apaga
        if (status === 404 || status === 410) mortas.push(s.endpoint);
        else console.error("falha ao avisar", status, (erro as Error).message);
      }
    }),
  );
  if (mortas.length) await admin.rpc("remover_inscricoes_mortas", { p_endpoints: mortas });
  return receberam.size;
}

async function inscricoesDe(ids: string[]) {
  if (ids.length === 0) return [] as Inscricao[];
  const { data, error } = await admin.rpc("inscricoes_de", { p_perfis: ids });
  if (error) throw error;
  return (data ?? []) as Inscricao[];
}

// Cliente com o login de quem chamou (respeita as regras do banco)
function clienteDoUsuario(req: Request) {
  const autorizacao = req.headers.get("Authorization") ?? "";
  if (!autorizacao.startsWith("Bearer ")) return null;
  return createClient(URL_SB, CHAVE_PUBLICA, {
    auth: { persistSession: false },
    global: { headers: { Authorization: autorizacao } },
  });
}

// ---------------------------------------------------------------------
async function lembretes(req: Request) {
  const segredo = req.headers.get("x-segredo") ?? "";
  const { data: ok } = await admin.rpc("conferir_segredo_cron", { p_segredo: segredo });
  if (!ok) return resposta({ erro: "sem permissão" }, 401);

  const { data, error } = await admin.rpc("reivindicar_lembretes");
  if (error) throw error;
  const lista = (data ?? []) as { destinatario: string; titulo: string; corpo: string; url: string; etiqueta: string }[];
  const inscricoes = await inscricoesDe([...new Set(lista.map((l) => l.destinatario))]);

  let enviados = 0;
  for (const l of lista) {
    enviados += await enviar(
      inscricoes.filter((s) => s.perfil_id === l.destinatario),
      { titulo: l.titulo, corpo: l.corpo, url: l.url, etiqueta: l.etiqueta },
    );
  }
  return resposta({ lembretes: lista.length, enviados });
}

async function chamada(req: Request, corpo: Record<string, unknown>) {
  const usuario = clienteDoUsuario(req);
  if (!usuario) return resposta({ erro: "login" }, 401);

  const { data, error } = await usuario.rpc("preparar_chamada", {
    p_instrumento_id: Number(corpo.instrumento_id),
    p_data: String(corpo.data ?? ""),
    p_cidade_id: Number(corpo.cidade_id),
    p_raio_km: Number(corpo.raio_km),
    p_hora_inicio: corpo.hora_inicio ? String(corpo.hora_inicio) : null,
    p_hora_fim: corpo.hora_fim ? String(corpo.hora_fim) : null,
  });
  if (error) return resposta({ erro: "login" }, 401);

  const c = data as {
    erro?: string;
    destinatarios: string[];
    solicitante_id: string;
    nome: string;
    instrumento: string;
    cidade: string;
    dias: number;
    data: string;
    hora: string | null;
  };
  if (c.erro) return resposta({ erro: c.erro });
  if (!c.destinatarios?.length) return resposta({ enviados: 0 });

  // Até 2 dias antes = urgente (aviso com prioridade alta)
  const urgente = c.dias <= 2;
  const quando = c.dias === 0 ? "hoje" : c.dias === 1 ? "amanhã" : `dia ${c.data}`;
  const aviso: Aviso = {
    titulo: urgente ? `🚨 Urgente: procuram ${c.instrumento.toLowerCase()}` : `📣 Procuram ${c.instrumento.toLowerCase()}`,
    corpo: `${c.nome} precisa de ${c.instrumento.toLowerCase()} ${quando}${c.hora ? ` às ${c.hora}` : ""} em ${c.cidade}. Você está livre. Toque para ver.`,
    url: `/musico/${c.solicitante_id}`,
    etiqueta: `chamada-${c.solicitante_id}`,
    urgente,
  };
  const enviados = await enviar(await inscricoesDe(c.destinatarios), aviso);
  return resposta({ enviados, urgente });
}

async function teste(req: Request) {
  const usuario = clienteDoUsuario(req);
  const { data } = usuario ? await usuario.auth.getUser() : { data: { user: null } };
  if (!data.user) return resposta({ erro: "login" }, 401);
  const enviados = await enviar(await inscricoesDe([data.user.id]), {
    titulo: "🎶 Avisos ligados!",
    corpo: "É assim que o Tá Livre? vai te avisar dos shows e das chamadas.",
    url: "/perfil",
    etiqueta: "teste",
  });
  return resposta({ enviados });
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return resposta({ erro: "use POST" }, 405);
  try {
    const corpo = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    switch (corpo.acao) {
      case "preparar":
        return resposta({ publica: (await chavesVapid(true)).publica });
      case "lembretes":
        return await lembretes(req);
      case "chamada":
        return await chamada(req, corpo);
      case "teste":
        return await teste(req);
      default:
        return resposta({ erro: "ação desconhecida" }, 400);
    }
  } catch (erro) {
    console.error(erro);
    return resposta({ erro: "falha interna" }, 500);
  }
});
