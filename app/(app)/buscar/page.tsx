import Form from "next/form";
import Link from "next/link";
import { BotaoConvidar } from "@/components/BotaoConvidar";
import {
  buscarDisponiveis,
  listarCidades,
  listarInstrumentos,
  obterMeuPerfil,
  registrarMetrica,
} from "@/lib/dados";
import { dataCurta, ehDataValida, hojeSP } from "@/lib/datas";
import { CartaoMusico } from "./CartaoMusico";

// Distâncias oferecidas no filtro (km)
const RAIOS = [10, 20, 40, 60, 100, 150];

const campo = "mt-2 w-full rounded-xl border border-borda bg-cartao px-4 py-3.5 text-base";

// BUSCAR — /buscar?instrumento=5&data=2026-12-19&cidade=1&raio=40
export default async function Buscar({ searchParams }: PageProps<"/buscar">) {
  const params = await searchParams;
  const texto = (chave: string) => (typeof params[chave] === "string" ? (params[chave] as string) : "");

  const [perfil, cidades, instrumentos] = await Promise.all([
    obterMeuPerfil(),
    listarCidades(),
    listarInstrumentos(),
  ]);

  // Lê e confere os filtros da URL
  const hoje = hojeSP();
  const instrumentoId = Number(texto("instrumento"));
  const instrumento = instrumentos.find((i) => i.id === instrumentoId) ?? null;
  const data = ehDataValida(texto("data")) ? texto("data") : hoje;
  const cidadeId = Number(texto("cidade")) || perfil.cidade_id || cidades[0]?.id;
  const cidade = cidades.find((c) => c.id === cidadeId) ?? null;
  const raioPedido = Number(texto("raio"));
  const raio = RAIOS.includes(raioPedido) ? raioPedido : 40;

  // Só busca quando o instrumento foi escolhido
  const podeBuscar = Boolean(instrumento && cidade);
  const resultados = podeBuscar
    ? await buscarDisponiveis({ instrumentoId, data, cidadeId: cidade!.id, raioKm: raio })
    : [];

  if (podeBuscar) {
    await registrarMetrica(resultados.length ? "busca" : "busca_sem_resultado", {
      instrumento: instrumento!.nome,
      cidade: cidade!.nome,
      data,
      raio,
      resultados: resultados.length,
    });
  }

  // Leva os filtros para o perfil e para a mensagem do WhatsApp
  const contexto = podeBuscar
    ? `?${new URLSearchParams({ data, instrumento: instrumento!.nome, cidade: cidade!.nome })}`
    : "";

  return (
    <>
      <h1 className="text-3xl font-bold">Buscar músico</h1>
      <p className="mt-2 text-suave">Veja quem está livre na data do seu evento.</p>

      <Form
        key={`${instrumentoId}-${data}-${cidade?.id}-${raio}`}
        action="/buscar"
        className="mt-6 space-y-4 rounded-2xl border border-borda bg-cartao/40 p-4">
        <div>
          <label htmlFor="instrumento" className="block text-sm font-medium">
            Instrumento
          </label>
          <select id="instrumento" name="instrumento" defaultValue={instrumento?.id ?? ""} required className={campo}>
            <option value="" disabled>
              Escolha…
            </option>
            {instrumentos.map((i) => (
              <option key={i.id} value={i.id}>
                {i.nome}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="data" className="block text-sm font-medium">
            Data do evento
          </label>
          <input id="data" name="data" type="date" defaultValue={data} min={hoje} required className={campo} />
        </div>

        <div className="grid grid-cols-[1fr_auto] gap-3">
          <div>
            <label htmlFor="cidade" className="block text-sm font-medium">
              Cidade do evento
            </label>
            <select id="cidade" name="cidade" defaultValue={cidade?.id ?? ""} className={campo}>
              {cidades.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="raio" className="block text-sm font-medium">
              Até
            </label>
            <select id="raio" name="raio" defaultValue={raio} className={campo}>
              {RAIOS.map((r) => (
                <option key={r} value={r}>
                  {r} km
                </option>
              ))}
            </select>
          </div>
        </div>

        <button
          type="submit"
          className="w-full rounded-2xl bg-destaque px-5 py-4 text-base font-semibold text-sobre-destaque hover:bg-destaque-forte"
        >
          Buscar
        </button>
      </Form>

      {/* Resultados */}
      {podeBuscar && (
        <section className="mt-8" aria-live="polite">
          <h2 className="text-lg font-semibold">
            {resultados.length === 0
              ? "Ninguém livre com esses filtros"
              : resultados.length === 1
                ? `1 ${instrumento!.nome.toLowerCase()} livre`
                : `${resultados.length} livres`}
            <span className="block text-sm font-normal text-suave">
              {dataCurta(data)} · até {raio} km de {cidade!.nome}
            </span>
          </h2>

          {resultados.length > 0 ? (
            <div className="mt-4 space-y-3">
              {resultados.map((musico) => (
                <CartaoMusico key={musico.id} musico={musico} contexto={contexto} />
              ))}
              <p className="pt-2 text-center text-xs text-suave">
                Primeiro aparece quem atualizou a agenda nos últimos 14 dias.
              </p>
            </div>
          ) : (
            <div className="mt-4 space-y-4 rounded-2xl border border-dashed border-borda p-5">
              {raio < 150 && (
                <Link
                  href={`/buscar?${new URLSearchParams({
                    instrumento: String(instrumentoId),
                    data,
                    cidade: String(cidade!.id),
                    raio: String(RAIOS[RAIOS.indexOf(raio) + 1] ?? 150),
                  })}`}
                  className="block rounded-xl border border-borda px-4 py-3 text-center text-sm font-medium hover:border-suave"
                >
                  Aumentar a distância
                </Link>
              )}
              <p className="text-sm leading-relaxed text-suave">
                O app ainda está crescendo na região. Conhece algum {instrumento!.nome.toLowerCase()}?
                Convide: quanto mais músicos, mais fácil achar substituto.
              </p>
              <BotaoConvidar codigo={perfil.codigo_convite} />
            </div>
          )}
        </section>
      )}
    </>
  );
}
