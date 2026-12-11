import Link from "next/link";
import { BotaoConvidar } from "@/components/BotaoConvidar";
import { IconeInstagram } from "@/components/IconeInstagram";
import { AtivarAvisos } from "@/components/AtivarAvisos";
import { InstalarApp } from "@/components/InstalarApp";
import { ListaVideos } from "@/components/ListaVideos";
import { SeloMusico } from "@/components/SeloMusico";
import { listarInstrumentos, meuLinkAgenda, meusConvidados, obterMeuPerfil, obterSomInstrumento, souAdmin } from "@/lib/dados";
import { CompartilharAgenda } from "@/components/CompartilharAgenda";
import { linkInstagram } from "@/lib/instagram";
import { formatarWhatsApp } from "@/lib/whatsapp";
import { sair } from "./actions";
import { ChaveSons } from "./ChaveSons";
import { EscolhaSom } from "./EscolhaSom";
import { ExcluirConta } from "./ExcluirConta";

// MEU PERFIL — dados, convite, sair e excluir conta
export default async function MeuPerfilPagina() {
  const [perfil, instrumentos, somInstrumento, convidados, admin, codigoAgenda] = await Promise.all([
    obterMeuPerfil(),
    listarInstrumentos(),
    obterSomInstrumento(),
    meusConvidados(),
    souAdmin(),
    meuLinkAgenda(),
  ]);

  return (
    <>
      <div className="flex items-center gap-4">
        {perfil.foto_url ? (
          // Foto da conta Google
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={perfil.foto_url}
            alt=""
            width={72}
            height={72}
            referrerPolicy="no-referrer"
            className="h-18 w-18 rounded-full border border-borda object-cover"
          />
        ) : (
          <div
            aria-hidden="true"
            className="flex h-18 w-18 items-center justify-center rounded-full bg-cartao text-2xl font-bold text-destaque"
          >
            {perfil.nome.charAt(0).toUpperCase()}
          </div>
        )}
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-bold">{perfil.nome}</h1>
          <p className="text-suave">{perfil.instrumento_nomes.join(" · ")}</p>
        </div>
      </div>
      <SeloMusico trabalhos={perfil.trabalhos_confirmados} tocaDesde={perfil.toca_desde} className="mt-4" />

      <dl className="mt-8 divide-y divide-borda rounded-2xl border border-borda bg-cartao">
        <Linha rotulo="Cidade" valor={perfil.cidade_nome ?? "—"} />
        <Linha rotulo="Topa ir até" valor={`${perfil.raio_km} km`} />
        <Linha rotulo="Toca desde" valor={perfil.toca_desde ? String(perfil.toca_desde) : "—"} />
        <Linha rotulo="WhatsApp" valor={perfil.whatsapp ? formatarWhatsApp(perfil.whatsapp) : "—"} />
        <Linha
          rotulo="Instagram"
          valor={
            perfil.instagram ? (
              // Toque abre direto no app do Instagram
              <a
                href={linkInstagram(perfil.instagram)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-destaque underline-offset-4 hover:underline"
              >
                <IconeInstagram className="h-4.5 w-4.5 shrink-0" />@{perfil.instagram}
              </a>
            ) : (
              "—"
            )
          }
        />
      </dl>

      <ListaVideos videos={perfil.videos} />

      <Link
        href="/onboarding?editar=1"
        className="mt-4 block rounded-2xl border border-borda px-5 py-4 text-center text-base font-medium hover:border-suave"
      >
        Editar perfil
      </Link>

      {/* Painel do dono: o link só aparece para a conta de administrador */}
      {admin && (
        <Link
          href="/painel"
          className="mt-3 flex items-center justify-between rounded-2xl border border-destaque/40 bg-destaque/10 px-4 py-3 font-medium hover:bg-destaque/15"
        >
          <span>📊 Painel do app</span>
          <span aria-hidden="true" className="text-destaque">
            ›
          </span>
        </Link>
      )}

      <div className="mt-4 space-y-3">
        <InstalarApp variante="perfil" />
        <AtivarAvisos variante="perfil" />
        <ChaveSons />
        <EscolhaSom instrumentos={instrumentos.map((i) => ({ id: i.id, nome: i.nome }))} atual={somInstrumento} />
      </div>

      {/* Link "Tá livre?": a agenda que o músico manda para quem pergunta */}
      {codigoAgenda && (
        <section className="mt-10">
          <h2 className="text-lg font-semibold">Sua agenda pra mandar</h2>
          <p className="mt-1 text-sm leading-relaxed text-suave">
            Perguntaram se você tá livre? Mande o link: a pessoa vê seus dias livres e pede a data no WhatsApp. Ela
            vê só os horários ocupados — nunca o nome do show, o local ou o cachê.
          </p>
          <div className="mt-4 space-y-2">
            <CompartilharAgenda codigo={codigoAgenda} destaque />
            <Link
              href={`/musico/${perfil.id}`}
              className="block py-2 text-center text-sm font-medium text-destaque underline-offset-4 hover:underline"
            >
              Ver como os outros veem
            </Link>
          </div>
        </section>
      )}

      <section className="mt-10">
        <h2 className="text-lg font-semibold">Traga sua galera</h2>
        <p className="mt-1 text-sm leading-relaxed text-suave">
          A busca fica melhor quanto mais músicos da região estiverem aqui. Cada amigo que entrar pelo seu
          link conta pra você.
        </p>
        {convidados > 0 && (
          <p className="mt-3 inline-flex items-center gap-2 rounded-full border border-destaque/40 bg-destaque/10 px-3 py-1.5 text-sm text-destaque">
            🎸 Você já trouxe {convidados} {convidados === 1 ? "músico" : "músicos"}
          </p>
        )}
        <div className="mt-4">
          <BotaoConvidar codigo={perfil.codigo_convite} />
        </div>
      </section>

      <section className="mt-12 space-y-6 border-t border-borda pt-8">
        <form action={sair}>
          <button
            type="submit"
            className="w-full rounded-2xl border border-borda px-5 py-4 text-base font-medium hover:border-suave"
          >
            Sair
          </button>
        </form>
        <Link href="/privacidade" className="block text-sm text-suave underline underline-offset-2">
          Termos e Política de Privacidade
        </Link>
        <ExcluirConta />
      </section>
    </>
  );
}

function Linha({ rotulo, valor }: { rotulo: string; valor: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 px-5 py-4">
      <dt className="shrink-0 text-suave">{rotulo}</dt>
      <dd className="min-w-0 truncate text-right font-medium">{valor}</dd>
    </div>
  );
}
