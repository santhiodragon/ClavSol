-- =====================================================================
-- 014 — Painel do dono (só o administrador vê)
-- =====================================================================
-- Segurança em duas camadas:
--  1. A conta precisa estar na tabela "administradores" (só dá para
--     incluir direto no banco; o app não tem como).
--  2. O e-mail do login (Google) tem que ser o mesmo guardado lá.
-- Qualquer outra pessoa recebe "sem permissão" e a página dá 404.
-- (O administrador é incluído direto no banco, fora deste arquivo, para
--  o e-mail não ficar no código.)

create table public.administradores (
  perfil_id uuid primary key references public.perfis(id) on delete cascade,
  email     text not null,
  criado_em timestamptz not null default now()
);
alter table public.administradores enable row level security;
revoke all on public.administradores from anon, authenticated;

create function public.sou_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.administradores a
     where a.perfil_id = auth.uid()
       and lower(a.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

-- Todos os números do painel numa chamada só
create function public.painel_admin()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  v_7d   timestamptz := now() - interval '7 days';
  v_30d  timestamptz := now() - interval '30 days';
  r      jsonb;
begin
  if not public.sou_admin() then
    raise exception 'sem permissão' using errcode = '42501';
  end if;

  select jsonb_build_object(
    'gerado_em', now(),

    'resumo', jsonb_build_object(
      'musicos',     (select count(*) from public.perfis where onboarding_completo),
      'incompletos', (select count(*) from public.perfis where not onboarding_completo),
      'novos_7d',    (select count(*) from public.perfis where onboarding_completo and criado_em > v_7d),
      'novos_30d',   (select count(*) from public.perfis where onboarding_completo and criado_em > v_30d),
      'ativos_7d',   (select count(distinct pid) from (
                        select perfil_id as pid from public.metricas where criado_em > v_7d and perfil_id is not null
                        union all select perfil_id from public.eventos where criado_em > v_7d
                        union all select id from public.perfis where agenda_atualizada_em > v_7d) a),
      'ativos_30d',  (select count(distinct pid) from (
                        select perfil_id as pid from public.metricas where criado_em > v_30d and perfil_id is not null
                        union all select perfil_id from public.eventos where criado_em > v_30d
                        union all select id from public.perfis where agenda_atualizada_em > v_30d) a),
      'com_avisos',  (select count(distinct perfil_id) from public.push_inscricoes),
      'shows_total', (select count(*) from public.eventos),
      'shows_30d',   (select count(*) from public.eventos where criado_em > v_30d)
    ),

    -- Últimos 30 dias, dia a dia (horário de Brasília)
    'por_dia', (
      select jsonb_agg(jsonb_build_object(
               'dia', d::date,
               'cadastros', (select count(*) from public.perfis p
                              where (p.criado_em at time zone 'America/Sao_Paulo')::date = d::date),
               'buscas',    (select count(*) from public.metricas m
                              where m.tipo in ('busca', 'busca_sem_resultado')
                                and (m.criado_em at time zone 'America/Sao_Paulo')::date = d::date),
               'chamadas',  (select count(*) from public.metricas m
                              where m.tipo = 'clique_whatsapp'
                                and (m.criado_em at time zone 'America/Sao_Paulo')::date = d::date)
             ) order by d)
        from generate_series(v_hoje - 29, v_hoje, interval '1 day') d
    ),

    'buscas', jsonb_build_object(
      'total_30d',        (select count(*) from public.metricas where tipo in ('busca', 'busca_sem_resultado') and criado_em > v_30d),
      'sem_resultado_30d',(select count(*) from public.metricas where tipo = 'busca_sem_resultado' and criado_em > v_30d),
      'por_instrumento', (
        select coalesce(jsonb_agg(x), '[]'::jsonb) from (
          select coalesce(dados ->> 'instrumento', '—') as nome,
                 count(*) as buscas,
                 count(*) filter (where tipo = 'busca_sem_resultado') as sem_resultado
            from public.metricas
           where tipo in ('busca', 'busca_sem_resultado') and criado_em > v_30d
           group by 1 order by 2 desc, 1 limit 8) x),
      'por_cidade', (
        select coalesce(jsonb_agg(x), '[]'::jsonb) from (
          select coalesce(dados ->> 'cidade', '—') as nome, count(*) as buscas
            from public.metricas
           where tipo in ('busca', 'busca_sem_resultado') and criado_em > v_30d
           group by 1 order by 2 desc, 1 limit 6) x)
    ),

    'interacoes_30d', jsonb_build_object(
      'ver_perfil', (select count(*) from public.metricas where tipo = 'ver_perfil' and criado_em > v_30d),
      'whatsapp',   (select count(*) from public.metricas where tipo = 'clique_whatsapp' and criado_em > v_30d),
      'instagram',  (select count(*) from public.metricas where tipo = 'clique_instagram' and criado_em > v_30d),
      'convites',   (select count(*) from public.metricas where tipo = 'convite_enviado' and criado_em > v_30d)
    ),

    'chamadas_urgentes', jsonb_build_object(
      'total_30d',   (select count(*) from public.chamadas where criado_em > v_30d),
      'avisados_30d',(select coalesce(sum(destinatarios), 0) from public.chamadas where criado_em > v_30d)
    ),

    'deu_certo', jsonb_build_object(
      'contatos_30d', (select count(*) from public.contatos where criado_em > v_30d),
      'confirmados',  (select count(*) from public.contatos where confirmado_em is not null),
      'nao_rolou',    (select count(*) from public.contatos
                        where confirmado_em is null and (resposta_solicitante = false or resposta_musico = false)),
      'esperando',    (select count(*) from public.contatos
                        where confirmado_em is null
                          and coalesce(resposta_solicitante, true) and coalesce(resposta_musico, true)
                          and data_trabalho >= v_hoje - 14)
    ),

    'oferta', jsonb_build_object(
      'por_instrumento', (
        select coalesce(jsonb_agg(x), '[]'::jsonb) from (
          select i.nome, count(*) as musicos
            from public.perfil_instrumentos pi
            join public.instrumentos i on i.id = pi.instrumento_id
            join public.perfis p on p.id = pi.perfil_id and p.onboarding_completo
           group by i.nome order by 2 desc, 1) x),
      'por_cidade', (
        select coalesce(jsonb_agg(x), '[]'::jsonb) from (
          select c.nome, count(*) as musicos
            from public.perfis p
            join public.cidades c on c.id = p.cidade_id
           where p.onboarding_completo
           group by c.nome order by 2 desc, 1) x)
    ),

    'funil', jsonb_build_object(
      'entraram',     (select count(*) from public.perfis),
      'completaram',  (select count(*) from public.perfis where onboarding_completo),
      'criaram_show', (select count(distinct perfil_id) from public.eventos),
      'buscaram',     (select count(distinct perfil_id) from public.metricas where tipo in ('busca', 'busca_sem_resultado')),
      'chamaram',     (select count(distinct perfil_id) from public.metricas where tipo = 'clique_whatsapp')
    ),

    'convites', (
      select coalesce(jsonb_agg(x), '[]'::jsonb) from (
        select p.nome, count(*) as trouxe
          from public.perfis c
          join public.perfis p on p.id = c.convidado_por
         where c.onboarding_completo
         group by p.nome order by 2 desc, 1 limit 5) x),

    'ultimos', (
      select coalesce(jsonb_agg(x), '[]'::jsonb) from (
        select p.nome,
               c.nome as cidade,
               (select string_agg(i.nome, ', ' order by i.ordem)
                  from public.perfil_instrumentos pi
                  join public.instrumentos i on i.id = pi.instrumento_id
                 where pi.perfil_id = p.id) as instrumentos,
               p.criado_em,
               p.onboarding_completo as completo,
               p.trabalhos_confirmados as trabalhos
          from public.perfis p
          left join public.cidades c on c.id = p.cidade_id
         order by p.criado_em desc
         limit 15) x)
  ) into r;

  return r;
end;
$$;

revoke execute on function public.sou_admin() from public, anon;
revoke execute on function public.painel_admin() from public, anon;
grant execute on function public.sou_admin() to authenticated;
grant execute on function public.painel_admin() to authenticated;
