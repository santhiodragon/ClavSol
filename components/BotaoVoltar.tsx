"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

// Volta para a tela anterior (mantendo os filtros da busca).
// Se a pessoa abriu o link direto, vai para o endereço reserva.
export function BotaoVoltar({ reserva, children }: { reserva: string; children: React.ReactNode }) {
  const router = useRouter();
  return (
    <Link
      href={reserva}
      onClick={(e) => {
        if (window.history.length > 1) {
          e.preventDefault();
          router.back();
        }
      }}
      className="text-sm text-suave underline underline-offset-2"
    >
      {children}
    </Link>
  );
}
