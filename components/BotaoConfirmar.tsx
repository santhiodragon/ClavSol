"use client";

import { useFormStatus } from "react-dom";

// Botão de envio que pede confirmação antes (para excluir coisas)
export function BotaoConfirmar({
  pergunta,
  children,
  className,
}: {
  pergunta: string;
  children: React.ReactNode;
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      onClick={(e) => {
        if (!window.confirm(pergunta)) e.preventDefault();
      }}
      className={`${className ?? ""} disabled:opacity-60`}
    >
      {pending ? "Aguarde…" : children}
    </button>
  );
}
