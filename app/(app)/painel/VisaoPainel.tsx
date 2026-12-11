import { BotaoVoltar } from "@/components/BotaoVoltar";
import { GraficoDias } from "./GraficoDias";

// Tela do painel (só desenha; quem busca e protege é a page.tsx)

type Linha = { nome: string } & Record<string, number | string>;
export type Painel = {
  gerado_em: string;
  resumo: Record<
    "musicos" | "incompletos" | "novos_7d" | "novos_30d" | "ativos_7d" | "ativos_30d" | "com_avisos" | "shows_total" | "shows_30d",
    number
  >;
  por_dia: { dia: string; cadastros: number; buscas: number; chamadas: number }[];
  buscas: { total_30d: number; sem_resultado_30d: number; por_instrumento: Linha[]; por_cidade: Linha[] };
  interacoes_30d: Record<"ver_perfil" | "whatsapp" | "instagram" | "convites", number>;
  chamadas_urgentes: { total_30d: number; avisados_30d: number };
  deu_certo: Record<"contatos_30d" | "confirmados" | "nao_rolou" | "esperando", number>;
  oferta: { por_instrumento: Linha[]; por_cidade: Linha[] };
  funil: Record<"entraram" | "completaram" | "criaram_show" | "buscaram" | "chamaram", number>;
  convites: { nome: string; trouxe: number }[];
  ultimos: { nome: string; cidade: string | null; instrumentos: string | null; criado_em: string; completo: boolean; trabalhos: number }[];
};

const porcento = (parte: number, todo: number) => (todo ? `${Math.round((parte / todo) * 100)}%` : "—");

function Bloco({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="mb-3 text-lg font-semibold">{titulo}</h2>
      {children}
    </section>
  );
}

// Cartão de número (rótulo + valor + detalhe)
function Numero({ rotulo, valor, detalhe }: { rotulo: string; valor: number | string; detalhe?: string }) {
  return (
    <div className="rounded-2xl border border-borda bg-cartao p-3.5">
      <p className="text-xs text-suave">{rotulo}</p>
      <p className="mt-1 text-2xl font-bold tabular-nums">{valor}</p>
      {detalhe && <p className="mt-0.5 text-xs text-suave">{detalhe}</p>}
    </div>
  );
}

// Barras horizontais em ordem (uma cor só; o número fica escrito ao lado)
function Ranking({ linhas, campo, extra, vazio }: { linhas: Linha[]; campo: string; extra?: (l: Linha) => string | null; vazio: string }) {
  if (linhas.length === 0) return <p className="rounded-2xl border border-borda bg-cartao p-4 text-sm text-suave">{vazio}</p>;
  const maximo = Math.max(1, ...linhas.map((l) => Number(l[campo])));
  return (
    <ul className="space-y-2.5 rounded-2xl border border-borda bg-cartao p-4">
      {linhas.map((l) => {
        const n = Number(l[campo]);
        const obs = extra?.(l);
        return (
          <li key={l.nome}>
            <div className="flex items-baseline justify-between gap-2 text-sm">
              <span className="truncate">{l.nome}</span>
              <span className="shrink-0 tabular-nums">
                <strong>{n}</strong>
                {obs && <span className="text-suave"> · {obs}</span>}
              </span>
            </div>
            <div className="mt-1 h-1.5 rounded-full bg-borda/60">
              <div className="h-full rounded-full bg-destaque" style={{ width: `${(n / maximo) * 100}%` }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function VisaoPainel({ p }: { p: Painel }) {
  const r = p.resumo;
  const f = p.funil;
  const dc = p.deu_certo;
  const respondidos = dc.confirmados + dc.nao_rolou;

  const passosFunil: [string, number][] = [
    ["Entraram com o Google", f.entraram],
    ["Completaram o cadastro", f.completaram],
    ["Colocaram um show na agenda", f.criaram_show],
    ["Fizeram uma busca", f.buscaram],
    ["Chamaram alguém no WhatsApp", f.chamaram],
  ];

  const atualizado = new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(p.gerado_em));

  return (
    <>
      <BotaoVoltar reserva="/perfil">← Voltar</BotaoVoltar>
      <div className="mt-4 flex items-end justify-between gap-3">
        <div>
          <p className="text-sm text-suave">Só você vê esta tela</p>
          <h1 className="mt-1 text-3xl font-bold">Painel</h1>
        </div>
        <p className="pb-1 text-xs text-suave">Atualizado {atualizado}</p>
      </div>

      {/* Número principal */}
      <div className="mt-6 rounded-2xl border border-destaque/40 bg-destaque/10 p-5">
        <p className="text-sm text-suave">Músicos no app</p>
        <p className="mt-1 text-5xl font-bold tabular-nums">{r.musicos}</p>
        <p className="mt-1 text-sm text-suave">
          +{r.novos_7d} na semana · +{r.novos_30d} no mês
          {r.incompletos > 0 && ` · ${r.incompletos} não terminaram o cadastro`}
        </p>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3">
        <Numero rotulo="Ativos na semana" valor={r.ativos_7d} detalhe={`${r.ativos_30d} no mês · ${porcento(r.ativos_7d, r.musicos)} da base`} />
        <Numero rotulo="Avisos ligados" valor={r.com_avisos} detalhe={`${porcento(r.com_avisos, r.musicos)} dos músicos`} />
        <Numero rotulo="Shows na agenda" valor={r.shows_total} detalhe={`+${r.shows_30d} no mês`} />
        <Numero rotulo="Chamadas no WhatsApp" valor={p.interacoes_30d.whatsapp} detalhe="últimos 30 dias" />
      </div>

      <Bloco titulo="Dia a dia">
        <div className="space-y-3">
          <GraficoDias titulo="Cadastros" dias={p.por_dia.map((d) => ({ dia: d.dia, n: d.cadastros }))} />
          <GraficoDias titulo="Buscas" dias={p.por_dia.map((d) => ({ dia: d.dia, n: d.buscas }))} />
          <GraficoDias titulo="Chamadas no WhatsApp" dias={p.por_dia.map((d) => ({ dia: d.dia, n: d.chamadas }))} />
        </div>
      </Bloco>

      <Bloco titulo="Caminho do músico">
        <ul className="space-y-3 rounded-2xl border border-borda bg-cartao p-4">
          {passosFunil.map(([rotulo, n], i) => (
            <li key={rotulo}>
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <span>
                  <span className="text-suave">{i + 1}.</span> {rotulo}
                </span>
                <span className="shrink-0 tabular-nums">
                  <strong>{n}</strong>
                  {i > 0 && <span className="text-suave"> · {porcento(n, f.entraram)}</span>}
                </span>
              </div>
              <div className="mt-1 h-1.5 rounded-full bg-borda/60">
                <div className="h-full rounded-full bg-destaque" style={{ width: f.entraram ? `${(n / f.entraram) * 100}%` : "0" }} />
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-suave">Onde a barra cai mais é onde as pessoas desistem.</p>
      </Bloco>

      <Bloco titulo="Buscas (30 dias)">
        <div className="mb-3 grid grid-cols-2 gap-3">
          <Numero rotulo="Buscas" valor={p.buscas.total_30d} />
          <Numero
            rotulo="Sem ninguém livre"
            valor={p.buscas.sem_resultado_30d}
            detalhe={`${porcento(p.buscas.sem_resultado_30d, p.buscas.total_30d)} das buscas`}
          />
        </div>
        <p className="mb-2 text-sm text-suave">Instrumentos mais procurados</p>
        <Ranking
          linhas={p.buscas.por_instrumento}
          campo="buscas"
          extra={(l) => (Number(l.sem_resultado) ? `${l.sem_resultado} sem ninguém` : null)}
          vazio="Nenhuma busca ainda."
        />
        <p className="mb-2 mt-4 text-sm text-suave">Cidades onde mais buscam</p>
        <Ranking linhas={p.buscas.por_cidade} campo="buscas" vazio="Nenhuma busca ainda." />
        <p className="mt-2 text-xs text-suave">
          “Sem ninguém” = falta músico daquele instrumento. É quem você deve convidar primeiro.
        </p>
      </Bloco>

      <Bloco titulo="Deu certo?">
        <div className="grid grid-cols-2 gap-3">
          <Numero rotulo="Trabalhos confirmados" valor={dc.confirmados} detalhe="pelos dois lados" />
          <Numero rotulo="Taxa de sucesso" valor={porcento(dc.confirmados, respondidos)} detalhe={`${respondidos} respondidos`} />
          <Numero rotulo="Contatos no mês" valor={dc.contatos_30d} detalhe="chamaram alguém pra uma data" />
          <Numero rotulo="Esperando resposta" valor={dc.esperando} detalhe={`${dc.nao_rolou} ${dc.nao_rolou === 1 ? "não rolou" : "não rolaram"}`} />
        </div>
      </Bloco>

      <Bloco titulo="Interações (30 dias)">
        <div className="grid grid-cols-2 gap-3">
          <Numero rotulo="Perfis vistos" valor={p.interacoes_30d.ver_perfil} />
          <Numero rotulo="Cliques no Instagram" valor={p.interacoes_30d.instagram} />
          <Numero rotulo="Convites enviados" valor={p.interacoes_30d.convites} />
          <Numero
            rotulo="Chamadas urgentes"
            valor={p.chamadas_urgentes.total_30d}
            detalhe={`${p.chamadas_urgentes.avisados_30d} músicos avisados`}
          />
        </div>
      </Bloco>

      <Bloco titulo="Quem está no app">
        <p className="mb-2 text-sm text-suave">Por instrumento</p>
        <Ranking linhas={p.oferta.por_instrumento} campo="musicos" vazio="Ninguém ainda." />
        <p className="mb-2 mt-4 text-sm text-suave">Por cidade</p>
        <Ranking linhas={p.oferta.por_cidade} campo="musicos" vazio="Ninguém ainda." />
      </Bloco>

      {p.convites.length > 0 && (
        <Bloco titulo="Quem mais trouxe gente">
          <Ranking linhas={p.convites.map((c) => ({ nome: c.nome, trouxe: c.trouxe }))} campo="trouxe" vazio="" />
        </Bloco>
      )}

      <Bloco titulo="Últimos cadastros">
        <ul className="divide-y divide-borda rounded-2xl border border-borda bg-cartao">
          {p.ultimos.map((u, i) => (
            <li key={`${u.nome}-${i}`} className="px-4 py-3">
              <div className="flex items-baseline justify-between gap-2">
                <span className="truncate font-medium">{u.nome || "(sem nome)"}</span>
                <span className="shrink-0 text-xs text-suave tabular-nums">
                  {new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit" }).format(
                    new Date(u.criado_em),
                  )}
                </span>
              </div>
              <p className="mt-0.5 text-sm text-suave">
                {u.completo ? [u.instrumentos, u.cidade].filter(Boolean).join(" · ") || "—" : "Não terminou o cadastro"}
                {u.trabalhos > 0 && ` · ★ ${u.trabalhos}`}
              </p>
            </li>
          ))}
        </ul>
      </Bloco>

      <p className="mt-8 text-center text-xs text-suave">
        Dados de quem usa o app: use só para melhorar o serviço (LGPD).
      </p>
    </>
  );
}
