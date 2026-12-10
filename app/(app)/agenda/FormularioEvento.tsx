"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { CampoHorario } from "@/components/CampoHorario";
import { somarMeses } from "@/lib/datas";
import { centavosParaCampo } from "@/lib/dinheiro";
import { datasDaSerie, type Repeticao } from "@/lib/repeticao";
import type { Cidade, Evento, StatusEvento } from "@/lib/tipos";
import { salvarEvento, type EstadoAcao } from "./actions";

type Props = {
  evento: Evento | null; // null = show novo
  dataInicial: string;
  cidadeInicial: number | null;
  cidades: Cidade[];
};

const campo = "mt-2 w-full rounded-xl border border-borda bg-cartao px-4 py-3.5 text-base";
const rotulo = "block text-sm font-medium";

// Formulário de show (novo ou edição)
export function FormularioEvento({ evento, dataInicial, cidadeInicial, cidades }: Props) {
  const [estado, acao, salvando] = useActionState<EstadoAcao, FormData>(salvarEvento, { erro: null });
  const [status, setStatus] = useState<StatusEvento>(evento?.status ?? "confirmado");
  // Show novo pode se repetir (ex.: toda sexta no mesmo bar)
  const [dataShow, setDataShow] = useState(evento?.data ?? dataInicial);
  const [repetir, setRepetir] = useState<Repeticao>("nao");
  const [ate, setAte] = useState(() => `${somarMeses(dataInicial.slice(0, 7), 3)}${dataInicial.slice(7)}`);
  const quantos = repetir === "nao" ? 1 : datasDaSerie(dataShow, repetir, ate).length;
  const voltar = `/agenda?mes=${(evento?.data ?? dataInicial).slice(0, 7)}&dia=${evento?.data ?? dataInicial}`;

  const opcoesStatus: { valor: StatusEvento; texto: string }[] = [
    { valor: "confirmado", texto: "Confirmado" },
    { valor: "pendente", texto: "Pendente" },
    ...(evento ? [{ valor: "cancelado" as const, texto: "Cancelado" }] : []),
  ];

  return (
    <form action={acao} className="space-y-6">
      <input type="hidden" name="id" value={evento?.id ?? ""} />

      <div>
        <label htmlFor="titulo" className={rotulo}>
          Nome do show
        </label>
        <input
          id="titulo"
          name="titulo"
          required
          maxLength={100}
          defaultValue={evento?.titulo ?? ""}
          placeholder="Ex.: Casamento, Bar do Zé, freela banda X"
          className={campo}
        />
      </div>

      <div>
        <label htmlFor="data" className={rotulo}>
          Data
        </label>
        <input
          id="data"
          name="data"
          type="date"
          required
          value={dataShow}
          onChange={(e) => setDataShow(e.target.value)}
          className={campo}
        />
      </div>

      {/* Repetir: só na hora de criar (cada dia vira um show próprio) */}
      {!evento && (
        <div>
          <label htmlFor="repetir" className={rotulo}>
            Repetir
          </label>
          <select
            id="repetir"
            name="repetir"
            value={repetir}
            onChange={(e) => setRepetir(e.target.value as Repeticao)}
            className={campo}
          >
            <option value="nao">Não repete</option>
            <option value="semanal">Toda semana</option>
            <option value="quinzenal">A cada 2 semanas</option>
            <option value="mensal">Todo mês</option>
          </select>
          {repetir !== "nao" && (
            <>
              <label htmlFor="repetir_ate" className={`${rotulo} mt-4`}>
                Até
              </label>
              <input
                id="repetir_ate"
                name="repetir_ate"
                type="date"
                required
                min={dataShow}
                value={ate}
                onChange={(e) => setAte(e.target.value)}
                className={campo}
              />
              <p className="mt-1.5 text-xs text-suave">
                Vai criar <strong className="text-texto">{quantos} shows</strong> (máximo de 6 meses). Depois dá
                para editar ou cancelar cada dia separado.
              </p>
            </>
          )}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="hora_inicio" className={rotulo}>
            Começa
          </label>
          <div className="mt-2">
            <CampoHorario id="hora_inicio" name="hora_inicio" valorInicial={evento?.hora_inicio} rotulo="Começa" />
          </div>
        </div>
        <div>
          <label htmlFor="hora_fim" className={rotulo}>
            Termina
          </label>
          <div className="mt-2">
            <CampoHorario id="hora_fim" name="hora_fim" valorInicial={evento?.hora_fim} rotulo="Termina" />
          </div>
        </div>
      </div>

      <p className="-mt-3 text-xs text-suave">
        Role a roda ou toque no número para digitar. Com horário, você continua aparecendo nas buscas de outros períodos do dia. Sem horário, o dia
        todo fica ocupado.
      </p>

      <div>
        <label htmlFor="local" className={rotulo}>
          Local
        </label>
        <input
          id="local"
          name="local"
          maxLength={150}
          defaultValue={evento?.local ?? ""}
          placeholder="Nome do lugar ou endereço"
          className={campo}
        />
      </div>

      <div>
        <label htmlFor="cidade_id" className={rotulo}>
          Cidade
        </label>
        <select
          id="cidade_id"
          name="cidade_id"
          defaultValue={String(evento ? (evento.cidade_id ?? "") : (cidadeInicial ?? ""))}
          className={campo}
        >
          <option value="">Não informar</option>
          {cidades.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nome} - {c.uf}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="cache" className={rotulo}>
          Cachê (R$)
        </label>
        <input
          id="cache"
          name="cache"
          inputMode="decimal"
          defaultValue={centavosParaCampo(evento?.cache_centavos ?? null)}
          placeholder="Ex.: 350,00"
          className={campo}
        />
        <p className="mt-1.5 text-xs text-suave">Só você vê o cachê.</p>
      </div>

      <fieldset>
        <legend className={rotulo}>Situação</legend>
        <div className="mt-2 flex gap-2">
          {opcoesStatus.map((opcao) => (
            <label
              key={opcao.valor}
              className={`flex-1 cursor-pointer rounded-xl border px-3 py-3 text-center text-sm font-medium has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-texto ${
                status === opcao.valor
                  ? "border-destaque bg-destaque text-sobre-destaque"
                  : "border-borda bg-cartao"
              }`}
            >
              <input
                type="radio"
                name="status"
                value={opcao.valor}
                checked={status === opcao.valor}
                onChange={() => setStatus(opcao.valor)}
                className="sr-only"
              />
              {opcao.texto}
            </label>
          ))}
        </div>
        <p className="mt-1.5 text-xs text-suave">
          {status === "cancelado"
            ? "Cancelado libera o dia: você volta a aparecer nas buscas."
            : "Confirmado ou pendente: o dia aparece como ocupado para quem procura."}
        </p>
      </fieldset>

      <div>
        <label htmlFor="observacoes" className={rotulo}>
          Observações
        </label>
        <textarea
          id="observacoes"
          name="observacoes"
          rows={3}
          maxLength={500}
          defaultValue={evento?.observacoes ?? ""}
          placeholder="Repertório, figurino, contato do contratante…"
          className={campo}
        />
      </div>

      {estado.erro && (
        <p role="alert" className="rounded-xl border border-perigo/40 bg-perigo/10 p-3 text-sm text-perigo">
          {estado.erro}
        </p>
      )}

      <div className="flex gap-3">
        <Link href={voltar} className="rounded-2xl border border-borda px-5 py-4 text-base font-medium">
          Voltar
        </Link>
        <button
          type="submit"
          disabled={salvando}
          className="flex-1 rounded-2xl bg-destaque px-5 py-4 text-base font-semibold text-sobre-destaque hover:bg-destaque-forte disabled:opacity-60"
        >
          {salvando ? "Salvando…" : quantos > 1 ? `Salvar ${quantos} shows` : "Salvar show"}
        </button>
      </div>
    </form>
  );
}
