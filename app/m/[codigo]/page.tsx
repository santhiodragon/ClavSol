import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { AgendaPublica } from "@/components/AgendaPublica";
import { Avatar } from "@/components/Avatar";
import { IconeInstagram } from "@/components/IconeInstagram";
import { ListaVideos } from "@/components/ListaVideos";
import { Logo } from "@/components/Logo";
import { SeloMusico } from "@/components/SeloMusico";
import { diasLivres, montarDias } from "@/lib/agendaPublica";
import { descreverAtualizacao, ehDataValida, ehMesValido, hojeSP, primeiroDia, somarDias, somarMeses, ultimoDia } from "@/lib/datas";
import { linkInstagram } from "@/lib/instagram";
import { criarClienteServidor } from "@/lib/supabase/server";
import { IconeWhatsApp } from "@/app/(app)/buscar/CartaoMusico";
import { agendaDoLink } from "./dados";

// LINK DA AGENDA — /m/<código>
// O músico manda para contratante, dono de bar, outro músico...
//  - Quem já tem conta abre o perfil dentro do app (aba Buscar).
//  - Quem não tem vê esta página, sem precisar entrar.
// Mostra só os horários ocupados: nunca nome do evento, local ou cachê.

const MESES_A_FRENTE = 5;

// Prévia do link (WhatsApp, Instagram…): nome, instrumentos e datas livres
export async function generateMetadata({ params }: PageProps<"/m/[codigo]">): Promise<Metadata> {
  const { codigo } = await params;
  const hoje = hojeSP();
  const r = await agendaDoLink(codigo, hoje, somarDias(hoje, 29));
  if (!r) return { title: "Tá Livre?", robots: { index: false } };
  const primeiro = r.perfil.nome.split(" ")[0];
  const livres = diasLivres(montarDias(r.dias), 30);
  const titulo = `Agenda de ${primeiro} · Tá Livre?`;
  const descricao = `${r.perfil.instrumentos.join(" · ")} — ${livres} ${livres === 1 ? "data livre" : "datas livres"} nos próximos 30 dias. Escolha o dia e chame no WhatsApp.`;
  return {
    title: titulo,
    description: descricao,
    robots: { index: false, follow: false }, // agenda pessoal: fora do Google
    openGraph: { title: titulo, description: descricao, type: "profile" },
  };
}

export default async function AgendaCompartilhada({ params, searchParams }: PageProps<"/m/[codigo]">) {
  const { codigo } = await params;
  const busca = await searchParams;
  const hoje = hojeSP();
  const mesMinimo = hoje.slice(0, 7);
  const mesMaximo = somarMeses(mesMinimo, MESES_A_FRENTE);
  const pedido = typeof busca.mes === "string" && ehMesValido(busca.mes) ? busca.mes : mesMinimo;
  const mes = pedido < mesMinimo ? mesMinimo : pedido > mesMaximo ? mesMaximo : pedido;
  const diaPedido = typeof busca.dia === "string" && ehDataValida(busca.dia) ? busca.dia : null;

  const r = await agendaDoLink(codigo, primeiroDia(mes), ultimoDia(mes));
  if (!r) notFound();
  const { perfil } = r;

  // Já tem conta? Abre o perfil dentro do app, na aba Buscar
  const { data: sessao } = await (await criarClienteServidor()).auth.getClaims();
  if (sessao?.claims?.sub) redirect(`/musico/${perfil.id}?mes=${mes}${diaPedido ? `&data=${diaPedido}` : ""}`);

  const primeiro = perfil.nome.split(" ")[0];
  const hrefMes = (m: string) => `/m/${codigo}?mes=${m}`;

  return (
    <main className="mx-auto min-h-dvh max-w-md px-5 pb-16 pt-6">
      <Link href="/entrar" aria-label="Tá Livre? — conhecer o app" className="inline-block text-[28px]">
        <Logo slogan={false} />
      </Link>

      <div className="mt-6 flex items-center gap-4">
        <Avatar nome={perfil.nome} fotoUrl={perfil.foto_url} tamanho={72} />
        <div className="min-w-0">
          <p className="text-sm text-suave">Agenda de</p>
          <h1 className="truncate text-2xl font-bold">{perfil.nome}</h1>
          <p className="text-suave">{perfil.instrumentos.join(" · ")}</p>
        </div>
      </div>
      <SeloMusico trabalhos={perfil.trabalhos_confirmados} tocaDesde={perfil.toca_desde} className="mt-4" />
      {perfil.cidade && (
        <p className="mt-3 text-sm text-suave">
          📍 {perfil.cidade} · topa ir até {perfil.raio_km} km
        </p>
      )}

      <p className="mt-6 text-sm leading-relaxed">
        Toque num dia para ver os horários de {primeiro} e pedir a data direto no WhatsApp.
      </p>
      <div className="mt-3">
        <AgendaPublica
          key={mes}
          mes={mes}
          hoje={hoje}
          dias={montarDias(r.dias)}
          hrefAnterior={mes > mesMinimo ? hrefMes(somarMeses(mes, -1)) : null}
          hrefProximo={mes < mesMaximo ? hrefMes(somarMeses(mes, 1)) : null}
          diaInicial={diaPedido}
          atualizacao={descreverAtualizacao(perfil.agenda_atualizada_em)}
          contato={{ modelo: `/m/${codigo}/chamar?dia={dia}`, rotulo: "Pedir este dia no WhatsApp" }}
        />
      </div>

      <ListaVideos videos={perfil.videos} />

      {perfil.instagram && (
        <a
          href={linkInstagram(perfil.instagram)}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 flex items-center justify-between gap-3 rounded-2xl border border-borda bg-cartao px-5 py-4 hover:border-suave"
        >
          <span className="flex items-center gap-3">
            <IconeInstagram className="h-6.5 w-6.5 text-destaque" />
            <span>
              <span className="block font-medium">Ver no Instagram</span>
              <span className="block text-sm text-suave">@{perfil.instagram}</span>
            </span>
          </span>
          <span aria-hidden="true" className="text-xl text-suave">
            ↗
          </span>
        </a>
      )}

      <a
        href={`/m/${codigo}/chamar`}
        className="mt-6 flex items-center justify-center gap-2 rounded-2xl border border-destaque/60 px-5 py-4 text-base font-semibold text-destaque hover:bg-destaque/10"
      >
        <IconeWhatsApp />
        Falar com {primeiro}
      </a>

      {/* Convite para quem também é músico */}
      <Link
        href="/entrar"
        className="mt-10 block rounded-2xl border border-borda bg-cartao p-5 text-center hover:border-suave"
      >
        <span className="block font-semibold">É músico também? 🎸</span>
        <span className="mt-1 block text-sm text-suave">
          Tenha sua agenda assim e ache substituto em segundos. É grátis.
        </span>
      </Link>
    </main>
  );
}
