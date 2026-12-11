// Compartilhar texto pelo celular (WhatsApp, Instagram…). No computador,
// ou se o celular não tiver essa função, copia para a área de transferência.
// Devolve "compartilhado", "copiado" ou "cancelado".
export async function compartilharTexto(texto: string): Promise<"compartilhado" | "copiado" | "cancelado"> {
  if (navigator.share) {
    try {
      await navigator.share({ text: texto });
      return "compartilhado";
    } catch (e) {
      // A pessoa fechou a janela de compartilhar
      if ((e as Error).name === "AbortError") return "cancelado";
    }
  }
  try {
    await navigator.clipboard.writeText(texto);
    return "copiado";
  } catch {
    return "cancelado";
  }
}

export const linkDaAgenda = (codigo: string) => `${window.location.origin}/m/${codigo}`;
