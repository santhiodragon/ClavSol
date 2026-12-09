import { diasDesde } from "@/lib/datas";
import { confirmarAgenda } from "./actions";

// Mostra há quanto tempo a agenda foi atualizada (é o que aparece para
// quem te procura) e o botão para dizer que está tudo em dia.
export function SeloAgenda({ atualizadaEm }: { atualizadaEm: string | null }) {
  const dias = diasDesde(atualizadaEm);
  const desatualizada = dias === null || dias > 14;

  const texto =
    dias === null
      ? "Você ainda não marcou nada na agenda."
      : dias === 0
        ? "Agenda atualizada hoje."
        : dias === 1
          ? "Agenda atualizada ontem."
          : `Agenda atualizada há ${dias} dias.`;

  return (
    <div
      className={`flex items-center justify-between gap-3 rounded-2xl border p-4 text-sm ${
        desatualizada ? "border-destaque/50 bg-destaque/10" : "border-borda bg-cartao"
      }`}
    >
      <div>
        <p className="font-medium">{texto}</p>
        {desatualizada && (
          <p className="mt-0.5 text-suave">Quem procura músico confia mais em agenda recente.</p>
        )}
      </div>
      {dias !== 0 && (
        <form action={confirmarAgenda}>
          <button
            type="submit"
            className="shrink-0 whitespace-nowrap rounded-xl border border-destaque px-3 py-2 font-semibold text-destaque hover:bg-destaque hover:text-sobre-destaque"
          >
            Está em dia
          </button>
        </form>
      )}
    </div>
  );
}
