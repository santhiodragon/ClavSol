// Seletor de horário em lista (de 30 em 30 min).
// Substitui o relógio nativo do celular, que corta em algumas telas.

const OPCOES: string[] = [];
for (let h = 0; h < 24; h++) {
  for (const m of ["00", "30"]) OPCOES.push(`${String(h).padStart(2, "0")}:${m}`);
}

// "21:30" → "21h30", "21:00" → "21h"
function rotulo(hora: string) {
  const [h, m] = hora.split(":");
  return m === "00" ? `${Number(h)}h` : `${Number(h)}h${m}`;
}

export function CampoHorario({
  id,
  name,
  valorInicial,
  vazio = "—",
  className,
}: {
  id: string;
  name: string;
  valorInicial?: string | null; // "21:00" ou "21:00:00"
  vazio?: string;
  className?: string;
}) {
  const inicial = valorInicial ? valorInicial.slice(0, 5) : "";
  // Se o horário salvo não for de 30 em 30 (ex.: 20:15), mantém ele na lista
  const opcoes = inicial && !OPCOES.includes(inicial) ? [...OPCOES, inicial].sort() : OPCOES;

  return (
    <select id={id} name={name} defaultValue={inicial} className={className}>
      <option value="">{vazio}</option>
      {opcoes.map((hora) => (
        <option key={hora} value={hora}>
          {rotulo(hora)}
        </option>
      ))}
    </select>
  );
}
