// Cachê: a tela usa reais ("350,00") e o banco guarda centavos (35000).

// "350" | "350,00" | "1.200,50" | "R$ 80" → centavos. Vazio → null. Inválido → NaN.
export function reaisParaCentavos(texto: string): number | null {
  const limpo = texto.replace(/[R$\s]/g, "");
  if (!limpo) return null;
  if (!/^\d{1,3}(\.\d{3})*(,\d{1,2})?$|^\d+(,\d{1,2})?$/.test(limpo)) return NaN;
  const [inteiro, decimais = ""] = limpo.replace(/\./g, "").split(",");
  return Number(inteiro) * 100 + Number(decimais.padEnd(2, "0"));
}

// 35000 → "R$ 350,00"
export function formatarReais(centavos: number): string {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
    centavos / 100,
  );
}

// 35000 → "350,00" (para preencher o campo de edição)
export function centavosParaCampo(centavos: number | null): string {
  if (centavos === null) return "";
  return (centavos / 100).toFixed(2).replace(".", ",");
}
