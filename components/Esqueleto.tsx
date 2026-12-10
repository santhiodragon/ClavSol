// "Esqueleto" mostrado na hora em que a pessoa toca para trocar de tela,
// enquanto o servidor prepara os dados. Dá resposta imediata ao toque.

function Bloco({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-2xl bg-cartao ${className}`} />;
}

export function Esqueleto({ tipo }: { tipo: "agenda" | "lista" | "formulario" }) {
  return (
    <div aria-busy="true" aria-label="Carregando">
      <Bloco className="h-4 w-24 rounded-lg" />
      <Bloco className="mt-3 h-8 w-48 rounded-xl" />

      {tipo === "agenda" && (
        <>
          <Bloco className="mt-6 h-16" />
          <Bloco className="mt-4 aspect-[6/7]" />
        </>
      )}

      {tipo === "lista" && (
        <div className="mt-6 space-y-3">
          <Bloco className="h-28" />
          <Bloco className="h-28" />
          <Bloco className="h-28" />
        </div>
      )}

      {tipo === "formulario" && (
        <div className="mt-6 space-y-4">
          <Bloco className="h-14" />
          <Bloco className="h-14" />
          <Bloco className="h-14" />
          <Bloco className="mt-8 h-14" />
        </div>
      )}
    </div>
  );
}
