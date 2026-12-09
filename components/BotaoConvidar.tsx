"use client";

import { useState } from "react";

// Convida outros músicos: abre o compartilhamento do celular
// (ou copia o link, no computador). Quanto mais músicos, melhor a busca.
export function BotaoConvidar({ codigo }: { codigo: string }) {
  const [copiado, setCopiado] = useState(false);

  async function convidar() {
    const link = `${window.location.origin}/entrar?convite=${codigo}`;
    const texto =
      "Tô usando o Tá Livre? pra organizar minha agenda de shows e achar substituto rápido. Entra lá:";

    if (navigator.share) {
      try {
        await navigator.share({ title: "Tá Livre?", text: texto, url: link });
        return;
      } catch {
        // A pessoa fechou o compartilhamento: não faz nada
        return;
      }
    }
    await navigator.clipboard.writeText(`${texto} ${link}`);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2500);
  }

  return (
    <button
      type="button"
      onClick={convidar}
      className="w-full rounded-2xl bg-destaque px-5 py-4 text-base font-semibold text-sobre-destaque hover:bg-destaque-forte"
    >
      {copiado ? "Link copiado!" : "Convidar músicos"}
    </button>
  );
}
