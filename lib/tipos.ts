// Formatos dos dados que vêm do banco

export type Cidade = { id: number; nome: string; uf: string };

export type Instrumento = { id: number; nome: string };

export type Perfil = {
  id: string;
  nome: string;
  foto_url: string | null;
  whatsapp: string | null;
  instagram: string | null; // só o usuário, sem @
  toca_desde: number | null; // ano em que começou a tocar
  videos: string[]; // links de vídeos tocando (até 3)
  trabalhos_confirmados: number; // 0 = "Novo no app"
  cidade_id: number | null;
  raio_km: number;
  onboarding_completo: boolean;
  aceitou_termos_em: string | null;
  agenda_atualizada_em: string | null;
  codigo_convite: string;
};

export type MeuPerfil = Perfil & {
  instrumento_ids: number[];
  cidade_nome: string | null;
  instrumento_nomes: string[];
};

export type StatusEvento = "confirmado" | "pendente" | "cancelado";

export type Evento = {
  id: string;
  titulo: string;
  data: string; // "AAAA-MM-DD"
  hora_inicio: string | null; // "21:00:00"
  hora_fim: string | null;
  local: string | null;
  cidade_id: number | null;
  cache_centavos: number | null;
  status: StatusEvento;
  observacoes: string | null;
  recebido: boolean; // cachê já recebido
  serie_id: string | null; // shows criados juntos com "repetir"
};

// Resumo do dinheiro (contador do cachê)
export type ResumoFinanceiro = {
  meses: { mes: string; total: number; shows: number }[]; // últimos 6 meses (confirmados)
  maiorCache: number; // maior cachê confirmado no período
  faltaReceber: { total: number; shows: number }; // shows já tocados e não recebidos
};

export type Bloqueio = {
  id: string;
  data_inicio: string;
  data_fim: string;
  motivo: string | null;
};

// Resultado da busca (só dados públicos)
export type MusicoDisponivel = {
  id: string;
  nome: string;
  foto_url: string | null;
  cidade: string;
  distancia_km: number;
  agenda_atualizada_em: string | null;
  instrumentos: string[];
  toca_desde: number | null;
  trabalhos_confirmados: number;
};

// Perfil de outro músico (o que qualquer usuário logado pode ver)
export type PerfilPublico = {
  id: string;
  nome: string;
  foto_url: string | null;
  cidade_nome: string | null;
  raio_km: number;
  agenda_atualizada_em: string | null;
  instrumento_nomes: string[];
  instagram: string | null;
  toca_desde: number | null;
  videos: string[];
  trabalhos_confirmados: number;
};

export type TipoMetrica =
  | "busca"
  | "busca_sem_resultado"
  | "clique_whatsapp"
  | "ver_perfil"
  | "convite_enviado"
  | "clique_instagram";
