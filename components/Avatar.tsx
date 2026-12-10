// Foto do músico (da conta Google) ou a inicial do nome
export function Avatar({
  nome,
  fotoUrl,
  tamanho = 56,
}: {
  nome: string;
  fotoUrl: string | null;
  tamanho?: number;
}) {
  const estilo = { width: tamanho, height: tamanho };

  if (fotoUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={fotoUrl}
        alt=""
        width={tamanho}
        height={tamanho}
        referrerPolicy="no-referrer"
        style={estilo}
        className="shrink-0 rounded-full border border-borda object-cover"
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      style={{ ...estilo, fontSize: tamanho * 0.4 }}
      className="flex shrink-0 items-center justify-center rounded-full bg-borda font-bold text-destaque"
    >
      {nome.charAt(0).toUpperCase() || "?"}
    </div>
  );
}
