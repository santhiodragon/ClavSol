-- =====================================================================
-- 007 — Métrica "clique_instagram" (quantas vezes abriram o Instagram de
-- alguém pelo app). Troca a lista de tipos aceitos na tabela metricas.
-- =====================================================================

alter table public.metricas drop constraint metricas_tipo_check;
alter table public.metricas add constraint metricas_tipo_check check (tipo in (
  'busca', 'busca_sem_resultado', 'clique_whatsapp', 'ver_perfil', 'convite_enviado',
  'clique_instagram'));
