// Dados do link compartilhado (/m/<código>): perfil público + agenda.
// Usa o cliente SEM login, então só vê o que a função libera: horários
// ocupados e dias bloqueados — nunca título, local ou cachê.
import "server-only";
import { cache } from "react";
import { type LinhaAgenda } from "@/lib/agendaPublica";
import { criarClientePublico } from "@/lib/supabase/publico";

export type PerfilDoLink = {
  id: string;
  nome: string;
  foto_url: string | null;
  raio_km: number;
  agenda_atualizada_em: string | null;
  instagram: string | null;
  toca_desde: number | null;
  videos: string[];
  trabalhos_confirmados: number;
  cidade: string | null;
  instrumentos: string[];
};

// Código aleatório (10) ou apelido escolhido (3 a 30)
export const CODIGO = /^[A-Za-z0-9_.-]{3,30}$/;

// cache(): a página e a prévia do WhatsApp pedem a mesma coisa uma vez só
export const agendaDoLink = cache(
  async (codigo: string, inicio: string, fim: string): Promise<{ perfil: PerfilDoLink; dias: LinhaAgenda[] } | null> => {
    if (!CODIGO.test(codigo)) return null;
    const { data } = await criarClientePublico().rpc("agenda_compartilhada", {
      p_codigo: codigo,
      p_inicio: inicio,
      p_fim: fim,
    });
    return (data as { perfil: PerfilDoLink; dias: LinhaAgenda[] } | null) ?? null;
  },
);
