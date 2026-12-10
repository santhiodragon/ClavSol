import { formatarReais } from "@/lib/dinheiro";
import type { Evento } from "@/lib/tipos";

// Resumo automático do dinheiro do mês: soma o cachê dos shows do mês que
// está na tela. Confirmados = o total; pendentes aparecem à parte ("a
// confirmar"); cancelados não contam. Só o dono da agenda vê.

// "R$ 775,00" → "R$ 775" quando não tem centavos
function reais(centavos: number) {
  return formatarReais(centavos).replace(/,00$/, "");
}

export function CacheDoMes({ eventos, nomeMes }: { eventos: Evento[]; nomeMes: string }) {
  const validos = eventos.filter((e) => e.status !== "cancelado");
  if (validos.length === 0) return null;

  const confirmados = validos.filter((e) => e.status === "confirmado");
  const pendentes = validos.filter((e) => e.status === "pendente");
  const soma = (lista: Evento[]) => lista.reduce((total, e) => total + (e.cache_centavos ?? 0), 0);
  const total = soma(confirmados);
  const aConfirmar = soma(pendentes);
  const semCache = validos.filter((e) => e.cache_centavos === null).length;

  const detalhes = [
    `${confirmados.length} ${confirmados.length === 1 ? "show confirmado" : "shows confirmados"}`,
    aConfirmar > 0 ? `+ ${reais(aConfirmar)} a confirmar` : null,
    semCache > 0 ? `${semCache} sem cachê` : null,
  ].filter(Boolean);

  return (
    <section
      aria-label={`Cachê de ${nomeMes}`}
      className="flex items-center gap-3 rounded-2xl border border-borda bg-cartao px-4 py-3"
    >
      <span
        aria-hidden="true"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-destaque/15 text-destaque"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M12 3v18M16.5 7.5c-.8-1.3-2.4-2-4.5-2-2.6 0-4.3 1.3-4.3 3.1 0 4.4 9 2.4 9 6.9 0 1.9-1.8 3.2-4.7 3.2-2.3 0-4-.8-4.9-2.3" />
        </svg>
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm text-suave first-letter:uppercase">Cachê de {nomeMes.replace(/ de \d{4}$/, "")}</p>
        <p className="text-xs leading-snug text-suave">{detalhes.join(" · ")}</p>
      </div>
      <p className="shrink-0 text-lg font-semibold text-destaque">{reais(total)}</p>
    </section>
  );
}
