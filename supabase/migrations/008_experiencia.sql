-- =====================================================================
-- 008 — Sinais de experiência no perfil
--  • toca_desde: ano em que começou a tocar (opcional)
--  • videos: links de vídeos tocando (até 3, a coluna já existia) —
--    agora só aceita links https
--  • trabalhos_confirmados: trabalhos fechados pelo app e confirmados pelos
--    dois lados. Começa em 0 ("Novo no app"). Só o sistema altera (a etapa
--    de reputação vai usar funções próprias); o usuário não tem permissão.
-- =====================================================================

alter table public.perfis
  add column toca_desde smallint check (toca_desde is null or toca_desde between 1940 and 2100),
  add column trabalhos_confirmados integer not null default 0 check (trabalhos_confirmados >= 0);

-- Todos os links precisam ser https e de tamanho razoável
create function public.links_validos(links text[])
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(bool_and(l ~ '^https://[^[:space:]]{4,}$' and char_length(l) <= 300), true)
  from unnest(links) as l;
$$;

alter table public.perfis
  add constraint videos_sao_links check (public.links_validos(videos));

-- O próprio usuário edita o "toca desde" (videos já era editável)
grant update (toca_desde) on public.perfis to authenticated;
