"use server";

// Salva o cadastro inicial (e também a edição do perfil).
import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { criarClienteServidor } from "@/lib/supabase/server";
import { ANO_MINIMO, MAX_VIDEOS, anoAtualSP, normalizarVideo } from "@/lib/experiencia";
import { normalizarInstagram } from "@/lib/instagram";
import { normalizarWhatsApp } from "@/lib/whatsapp";

export type EstadoFormulario = { erro: string | null };

// Regras de validação (repetidas no banco por segurança)
const esquema = z.object({
  instrumentos: z
    .array(z.coerce.number().int().positive())
    .min(1, "Escolha pelo menos 1 instrumento.")
    .max(5, "Escolha no máximo 5 instrumentos."),
  cidade_id: z.coerce.number().int().positive({ message: "Escolha sua cidade." }),
  raio_km: z.coerce.number().int().min(5).max(200),
  nome: z.string().trim().min(2, "Digite seu nome artístico ou como te chamam.").max(80),
  whatsapp: z.string().transform((valor, ctx) => {
    const numero = normalizarWhatsApp(valor);
    if (!numero) {
      ctx.addIssue({ code: "custom", message: "WhatsApp inválido. Use DDD + número." });
      return z.NEVER;
    }
    return numero;
  }),
  // Opcional: vazio = sem Instagram
  instagram: z.string().transform((valor, ctx) => {
    const usuario = normalizarInstagram(valor);
    if (usuario === null) {
      ctx.addIssue({ code: "custom", message: "Instagram inválido. Use só o @ (ex.: @seunome)." });
      return z.NEVER;
    }
    return usuario || null;
  }),
  // Opcional: ano em que começou a tocar
  toca_desde: z.string().transform((valor, ctx) => {
    if (valor.trim() === "") return null;
    const ano = Number(valor);
    if (!Number.isInteger(ano) || ano < ANO_MINIMO || ano > anoAtualSP()) {
      ctx.addIssue({ code: "custom", message: `Ano em que começou a tocar inválido (entre ${ANO_MINIMO} e ${anoAtualSP()}).` });
      return z.NEVER;
    }
    return ano;
  }),
  // Opcional: até 3 links de vídeos tocando (YouTube, Instagram, TikTok…)
  videos: z.array(z.string()).transform((lista, ctx) => {
    const limpos: string[] = [];
    for (const item of lista) {
      const link = normalizarVideo(item);
      if (link === null) {
        ctx.addIssue({ code: "custom", message: "Link de vídeo inválido. Use YouTube, Instagram, TikTok, Facebook, Vimeo, Spotify, SoundCloud ou Google Drive." });
        return z.NEVER;
      }
      if (link) limpos.push(link);
    }
    return [...new Set(limpos)].slice(0, MAX_VIDEOS);
  }),
  aceite: z.literal("sim", { message: "Para continuar, aceite os Termos e a Política de Privacidade." }),
});

export async function salvarOnboarding(
  _estadoAnterior: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  const supabase = await criarClienteServidor();

  // 1. Quem está salvando? (nunca confiar no navegador)
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/entrar");

  // 2. Valida os dados
  const resultado = esquema.safeParse({
    instrumentos: formData.getAll("instrumentos"),
    cidade_id: formData.get("cidade_id"),
    raio_km: formData.get("raio_km"),
    nome: formData.get("nome") ?? "",
    whatsapp: formData.get("whatsapp") ?? "",
    instagram: formData.get("instagram") ?? "",
    toca_desde: formData.get("toca_desde") ?? "",
    videos: formData.getAll("videos").map(String),
    aceite: formData.get("aceite"),
  });
  if (!resultado.success) {
    return { erro: resultado.error.issues[0]?.message ?? "Confira os dados." };
  }
  const dados = resultado.data;
  const ids = [...new Set(dados.instrumentos)];

  // 3. Instrumentos: adiciona os novos e remove os desmarcados
  const { error: erroInserir } = await supabase
    .from("perfil_instrumentos")
    .upsert(
      ids.map((instrumento_id) => ({ perfil_id: user.id, instrumento_id })),
      { onConflict: "perfil_id,instrumento_id", ignoreDuplicates: true },
    );
  if (erroInserir) return { erro: "Não foi possível salvar seus instrumentos. Tente de novo." };

  const { error: erroRemover } = await supabase
    .from("perfil_instrumentos")
    .delete()
    .eq("perfil_id", user.id)
    .not("instrumento_id", "in", `(${ids.join(",")})`);
  if (erroRemover) return { erro: "Não foi possível atualizar seus instrumentos. Tente de novo." };

  // 4. Perfil — por último, para só marcar "completo" com tudo salvo
  const { data: perfilAtual } = await supabase
    .from("perfis")
    .select("aceitou_termos_em")
    .eq("id", user.id)
    .single();

  const { error: erroPerfil } = await supabase
    .from("perfis")
    .update({
      nome: dados.nome,
      whatsapp: dados.whatsapp,
      instagram: dados.instagram,
      toca_desde: dados.toca_desde,
      videos: dados.videos,
      cidade_id: dados.cidade_id,
      raio_km: dados.raio_km,
      // Guarda a data do PRIMEIRO aceite (prova de consentimento — LGPD)
      aceitou_termos_em: perfilAtual?.aceitou_termos_em ?? new Date().toISOString(),
      onboarding_completo: true,
    })
    .eq("id", user.id);
  if (erroPerfil) return { erro: "Não foi possível salvar seu perfil. Tente de novo." };

  // Entrou pelo link de convite de alguém? Registra quem convidou (o banco
  // só aceita para conta nova e nunca troca quem já estava marcado)
  const loja = await cookies();
  const convite = loja.get("convite")?.value;
  if (convite) {
    if (/^[0-9a-f]{8}$/.test(convite)) await supabase.rpc("registrar_convite", { p_codigo: convite });
    loja.delete("convite");
  }

  revalidatePath("/", "layout");
  redirect("/agenda");
}
