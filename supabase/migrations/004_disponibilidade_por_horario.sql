-- =====================================================================
-- Tá Livre? — Disponibilidade por HORÁRIO (já aplicado no seu projeto).
--
-- Regras da busca:
--   * Sem horário na busca: aparece só quem tem o DIA TODO livre.
--   * Com horário na busca: quem tem show em outro período do mesmo dia
--     aparece como livre, desde que haja 1h de folga antes e depois
--     (deslocamento/montagem).
--   * Show sem horário de início ocupa o dia todo.
--   * Show sem horário de fim dura 4h. Fim menor que o início = vira a
--     madrugada (ex.: 22h–2h).
--   * Bloqueios ocupam o dia todo.
-- =====================================================================

drop function if exists public.buscar_disponiveis(smallint, date, smallint, smallint);

create or replace function public.buscar_disponiveis(
  p_instrumento_id smallint,
  p_data           date,
  p_cidade_id      smallint,
  p_raio_km        smallint default 40,
  p_hora_inicio    time default null,
  p_hora_fim       time default null
)
returns table (
  id                   uuid,
  nome                 text,
  foto_url             text,
  cidade               text,
  distancia_km         integer,
  agenda_atualizada_em timestamptz,
  instrumentos         text[]
)
language sql stable security definer set search_path = '' as $$
  with janela as (
    select
      p_data + p_hora_inicio as ini,
      case
        when p_hora_inicio is null then null
        when p_hora_fim is null then p_data + p_hora_inicio + interval '4 hours'
        when p_hora_fim <= p_hora_inicio then p_data + p_hora_fim + interval '1 day'
        else p_data + p_hora_fim
      end as fim
  )
  select
    p.id,
    p.nome,
    p.foto_url,
    c.nome,
    round(d.km)::integer,
    p.agenda_atualizada_em,
    array(
      select i.nome
        from public.perfil_instrumentos pi2
        join public.instrumentos i on i.id = pi2.instrumento_id
       where pi2.perfil_id = p.id
       order by i.ordem
    )
  from public.perfis p
  join public.cidades c on c.id = p.cidade_id
  cross join (select lat, lng from public.cidades where id = p_cidade_id) o
  cross join janela j
  cross join lateral (select public.distancia_km(o.lat, o.lng, c.lat, c.lng) as km) d
  where auth.uid() is not null
    and p.onboarding_completo
    and p.id <> auth.uid()
    and exists (
      select 1 from public.perfil_instrumentos pi
       where pi.perfil_id = p.id and pi.instrumento_id = p_instrumento_id)
    and d.km <= least(p_raio_km, 300)
    and d.km <= p.raio_km
    and not exists (
      select 1 from public.eventos e
       where e.perfil_id = p.id
         and e.status <> 'cancelado'
         and (
           -- busca sem horário: qualquer show no dia ocupa
           (j.ini is null and e.data = p_data)
           -- busca com horário: show sem horário ocupa o dia todo
           or (j.ini is not null and e.data = p_data and e.hora_inicio is null)
           -- busca com horário x show com horário: choque com 1h de folga
           or (
             j.ini is not null
             and e.hora_inicio is not null
             and e.data between p_data - 1 and p_data + 1
             and (e.data + e.hora_inicio) - interval '1 hour' < j.fim
             and (case
                    when e.hora_fim is null then e.data + e.hora_inicio + interval '4 hours'
                    when e.hora_fim <= e.hora_inicio then e.data + e.hora_fim + interval '1 day'
                    else e.data + e.hora_fim
                  end) + interval '1 hour' > j.ini
           )
         ))
    and not exists (
      select 1 from public.bloqueios b
       where b.perfil_id = p.id and p_data between b.data_inicio and b.data_fim)
  order by
    (p.agenda_atualizada_em >= now() - interval '14 days') desc nulls last,
    d.km,
    p.agenda_atualizada_em desc nulls last
  limit 50;
$$;

-- Minicalendário do perfil: cada dia com compromisso vira
--   'ocupado' (bloqueio ou show sem horário) ou 'parcial' (só shows com horário).
-- Nunca devolve horário, local ou cachê.
create or replace function public.disponibilidade_dias(p_perfil_id uuid, p_inicio date, p_fim date)
returns table (dia date, situacao text)
language sql stable security definer set search_path = '' as $$
  with compromissos as (
    select e.data as dia, (e.hora_inicio is null) as dia_todo
      from public.eventos e
     where e.perfil_id = p_perfil_id
       and e.status <> 'cancelado'
       and e.data between p_inicio and p_fim
    union all
    select generate_series(greatest(b.data_inicio, p_inicio), least(b.data_fim, p_fim), interval '1 day')::date, true
      from public.bloqueios b
     where b.perfil_id = p_perfil_id
       and b.data_fim >= p_inicio
       and b.data_inicio <= p_fim
  )
  select x.dia, case when bool_or(x.dia_todo) then 'ocupado' else 'parcial' end
    from compromissos x
   where auth.uid() is not null
     and p_fim >= p_inicio
     and p_fim - p_inicio <= 62
   group by x.dia
   order by x.dia;
$$;

revoke execute on function public.buscar_disponiveis(smallint, date, smallint, smallint, time, time) from public, anon;
grant execute on function public.buscar_disponiveis(smallint, date, smallint, smallint, time, time) to authenticated;
revoke execute on function public.disponibilidade_dias(uuid, date, date) from public, anon;
grant execute on function public.disponibilidade_dias(uuid, date, date) to authenticated;
