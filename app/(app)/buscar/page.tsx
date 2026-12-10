import Form from "next/form";
import Link from "next/link";
import { BotaoConvidar } from "@/components/BotaoConvidar";
import { CampoHorario } from "@/components/CampoHorario";
import { IconeInstrumento } from "@/components/IconeInstrumento";
import {
  buscarDisponiveis,
  listarCidades,
  listarInstrumentos,
  obterMeuPerfil,
  registrarMetricaDepois,
} from "@/lib/dados";
import { dataCurta, ehDataValida, ehHoraValida, faixaHorario, hojeSP, somarDias } from "@/lib/datas";
import { CartaoMusico } from "./CartaoMusico";
import { ChamadaUrgente } from "./ChamadaUrgente";

// Distâncias oferecidas no filtro (km)
const RAIOS = [10, 20, 40, 60, 100, 150];

const campo = "mt-2 w-full rounded-xl border border-borda bg-cartao px-4 py-3.5 text-base";

// BUSCAR — /buscar?instrumento=5&data=2026-12-19&inicio=21:00&fim=23:00&cidade=1&raio=40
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
  // Horário é opcional; sem início, o fim é ignorado
  const horaInicio = ehHoraValida(texto("inicio")) ? texto("inicio").slice(0, 5) : null;
  const horaFim = horaInicio && ehHoraValida(texto("fim")) ? texto("fim").slice(0, 5) : null;
  const horario = faixaHorario(horaInicio, horaFim);

  // Só busca quando o instrumento foi escolhido
  const podeBuscar = Boolean(instrumento && cidade);
  const resultados = podeBuscar
    ? await buscarDisponiveis({
        instrumentoId,
        data,
        cidadeId: cidade!.id,
        raioKm: raio,
        horaInicio,
        horaFim,
      })
    : [];

  if (podeBuscar) {
    await registrarMetricaDepois(resultados.length ? "busca" : "busca_sem_resultado", {
      instrumento: instrumento!.nome,
      cidade: cidade!.nome,
      data,
      inicio: horaInicio,
      fim: horaFim,
      raio,
      resultados: resultados.length,
    });
  }

  // Leva os filtros para o perfil e para a mensagem do WhatsApp
  const contexto = podeBuscar
    ? `?${new URLSearchParams({
        data,
        instrumento: instrumento!.nome,
        cidade: cidade!.nome,
        ...(horaInicio ? { inicio: horaInicio } : {}),
        ...(horaFim ? { fim: horaFim } : {}),
      })}`
    : "";

  // Chamada urgente: evento em até 2 dias tem prioridade
  const urgente = data <= somarDias(hoje, 2);
  const chamada = podeBuscar && resultados.length > 0 && (
    <ChamadaUrgente
      key={contexto}
      filtros={{
        instrumento_id: instrumentoId,
        data,
        cidade_id: cidade!.id,
        raio_km: raio,
        hora_inicio: horaInicio,
        hora_fim: horaFim,
      }}
      quantos={resultados.length}
      urgente={urgente}
    />
  );

  return (
    <>
      <h1 className="text-3xl font-bold">Buscar músico</h1>
      <p className="mt-2 text-suave">Veja quem está livre na data do seu evento.</p>

      <Form
        key={`${instrumentoId}-${data}-${horaInicio}-${horaFim}-${cidade?.id}-${raio}`}
        action="/buscar"
        className="mt-6 space-y-4 rounded-2xl border border-borda bg-cartao/40 p-4">
        <fieldset>
          <legend className="text-sm font-medium">Quem você procura?</legend>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {instrumentos.map((i, posicao) => (
              <label
                key={i.id}
                className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border border-borda bg-cartao px-1 pb-2.5 pt-3 text-center text-sm transition hover:border-suave has-[:checked]:border-destaque has-[:checked]:bg-destaque/10 has-[:checked]:font-semibold has-[:checked]:text-destaque has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-destaque"
              >
                <input
                  type="radio"
                  name="instrumento"
                  value={i.id}
                  defaultChecked={i.id === instrumento?.id}
                  required={posicao === 0}
                  className="sr-only"
                />
                <IconeInstrumento nome={i.nome} className="h-10 w-10" />
                <span className="leading-tight">{i.nome}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div>
          <label htmlFor="data" className="block text-sm font-medium">
            Data do evento
          </label>
          <input id="data" name="data" type="date" defaultValue={data} min={hoje} required className={campo} />
        </div>

        <fieldset>
          <legend className="text-sm font-medium">Horário do evento (opcional)</legend>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="mt-2 text-xs text-suave">Começa</p>
              <CampoHorario id="inicio" name="inicio" valorInicial={horaInicio} rotulo="Começa" />
            </div>
            <div>
              <p className="mt-2 text-xs text-suave">Termina</p>
              <CampoHorario id="fim" name="fim" valorInicial={horaFim} rotulo="Termina" />
            </div>
          </div>
          <p className="mt-1.5 text-xs text-suave">
            Com horário, aparece também quem tem show em outro período do dia (com 1h de folga). Sem
            horário, só quem está com o dia todo livre.
          </p>
        </fieldset>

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
              {dataCurta(data)}
              {horario ? `, ${horario}` : " · dia todo"} · até {raio} km de {cidade!.nome}
            </span>
          </h2>

          {resultados.length > 0 ? (
            <div className="mt-4 space-y-3">
              {/* Em cima da hora, a chamada vem primeiro */}
              {urgente && chamada}
              {resultados.map((musico) => (
                <CartaoMusico key={musico.id} musico={musico} contexto={contexto} />
              ))}
              {!urgente && <div className="pt-2">{chamada}</div>}
              <p className="pt-2 text-center text-xs text-suave">
                Primeiro aparece quem atualizou a agenda nos últimos 14 dias.
              </p>
            </div>
          ) : (
            <div className="mt-4 space-y-4 rounded-2xl border border-dashed border-borda p-5">
              {!horario && (
                <p className="text-sm leading-relaxed text-suave">
                  Dica: informe o horário do evento. Aí aparece também quem tem outro show no mesmo dia,
                  em outro horário.
                </p>
              )}
              {raio < 150 && (
                <Link
                  href={`/buscar?${new URLSearchParams({
                    instrumento: String(instrumentoId),
                    data,
                    ...(horaInicio ? { inicio: horaInicio } : {}),
                    ...(horaFim ? { fim: horaFim } : {}),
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
