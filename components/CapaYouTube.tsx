"use client";

import { useState } from "react";

// Capa do vídeo do YouTube. Se não carregar (vídeo apagado, sem internet),
// some e deixa aparecer o fundo do cartão (com as barrinhas de som).
export function CapaYouTube({ codigo, reserva }: { codigo: string; reserva: React.ReactNode }) {
  const [falhou, setFalhou] = useState(false);
  if (falhou) return <>{reserva}</>;
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`https://i.ytimg.com/vi/${codigo}/hqdefault.jpg`}
        alt=""
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFalhou(true)}
        className="absolute inset-0 h-full w-full object-cover"
      />
      <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/10 to-black/75" />
    </>
  );
}
