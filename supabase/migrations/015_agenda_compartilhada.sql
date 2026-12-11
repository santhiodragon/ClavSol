-- =====================================================================
-- 015 — Agenda compartilhada ("Tá livre?" pessoal)
-- =====================================================================
-- O perfil de cada músico mostra a agenda dele dia a dia, com os
-- HORÁRIOS ocupados e NADA MAIS: sem nome do evento, sem local, sem cachê.
--  - Dia bloqueado aparece só como "bloqueado" (sem detalhes).
--  - Evento confirmado = "Evento fechado"; pendente = "Horário reservado".
-- O músico pode compartilhar um link (/m/<código>) com quem não usa o app:
-- abre a mesma agenda, sem precisar de login.

-- Código do link de cada músico (criado na 1ª vez que ele compartilha)
create table public.links_agenda (
  perfil_id uuid primary key references public.perfis(id) on delete cascade,
  codigo    text not null unique check (codigo ~ '^[A-Za-z0-9_-]{10}$'),
  criado_em timestamptz not null default now()
);
alter table public.links_agenda enable row level security;
revoke all on public.links_agenda from anon, authenticated;


-- Base (uso interno): linhas da agenda de um músico num período.
-- Só devolve o que pode ser mostrado: dia, se é bloqueio, horários e status.
create function public.agenda_linhas(p_perfil uuid, p_inicio date, p_fim date)
returns table (dia date, bloqueado boolean, inicio time, fim time, status text)
language sql
stable
set search_path = ''
as $$
  select x.dia, x.bloqueado, x.inicio, x.fim, x.status
    from (
      select generate_series(greatest(b.data_inicio, p_inicio), least(b.data_fim, p_fim), interval '1 day')::date as dia,
             true as bloqueado, null::time as inicio, null::time as fim, null::text as status
        from public.bloqueios b
       where b.perfil_id = p_perfil and b.data_fim >= p_inicio and b.data_inicio <= p_fim
      union all
      select e.data, false, e.hora_inicio, e.hora_fim, e.status
        from public.eventos e
       where e.perfil_id = p_perfil and e.status <> 'cancelado' and e.data between p_inicio and p_fim
    ) x
   order by x.dia, x.inicio nulls first;
$$;
revoke execute on function public.agenda_linhas(uuid, date, date) from public, anon, authenticated;


-- Músico logado vendo o perfil de outro (ou o próprio)
create function public.agenda_do_musico(p_perfil uuid, p_inicio date, p_fim date)
returns table (dia date, bloqueado boolean, inicio time, fim time, status text)
language sql
stable
security definer
set search_path = ''
as $$
  select l.dia, l.bloqueado, l.inicio, l.fim, l.status
    from public.agenda_linhas(p_perfil, p_inicio, p_fim) l
   where auth.uid() is not null
     and p_fim >= p_inicio and p_fim - p_inicio <= 62
     and exists (select 1 from public.perfis p
                  where p.id = p_perfil and (p.onboarding_completo or p.id = auth.uid()));
$$;


-- O meu link (cria um código aleatório na 1ª vez; depois devolve o mesmo)
create function public.meu_link_agenda()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v text;
begin
  if auth.uid() is null then
    raise exception 'sem login';
  end if;
  select codigo into v from public.links_agenda where perfil_id = auth.uid();
  if v is not null then
    return v;
  end if;
  loop
    -- 10 caracteres aleatórios (letras, números, - e _): impossível de adivinhar
    v := substr(translate(encode(extensions.gen_random_bytes(9), 'base64'), '+/', '-_'), 1, 10);
    begin
      insert into public.links_agenda (perfil_id, codigo) values (auth.uid(), v);
      return v;
    exception when unique_violation then
      select codigo into v from public.links_agenda where perfil_id = auth.uid();
      if v is not null then
        return v;
      end if;
    end;
  end loop;
end;
$$;


-- Quem abriu o link (sem login): perfil público + agenda do período.
-- Nunca devolve título, local ou cachê; o WhatsApp vem por outra função.
create function public.agenda_compartilhada(p_codigo text, p_inicio date, p_fim date)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  r    jsonb;
begin
  if p_codigo is null or p_codigo !~ '^[A-Za-z0-9_-]{10}$'
     or p_fim < p_inicio or p_fim - p_inicio > 62 then
    return null;
  end if;
  select l.perfil_id into v_id
    from public.links_agenda l
    join public.perfis p on p.id = l.perfil_id and p.onboarding_completo
   where l.codigo = p_codigo;
  if v_id is null then
    return null;
  end if;

  select jsonb_build_object(
           'perfil', jsonb_build_object(
             'id', p.id,
             'nome', p.nome,
             'foto_url', p.foto_url,
             'raio_km', p.raio_km,
             'agenda_atualizada_em', p.agenda_atualizada_em,
             'instagram', p.instagram,
             'toca_desde', p.toca_desde,
             'videos', p.videos,
             'trabalhos_confirmados', p.trabalhos_confirmados,
             'cidade', (select c.nome from public.cidades c where c.id = p.cidade_id),
             'instrumentos', (select coalesce(jsonb_agg(i.nome order by i.ordem), '[]'::jsonb)
                                from public.perfil_instrumentos pi
                                join public.instrumentos i on i.id = pi.instrumento_id
                               where pi.perfil_id = p.id)
           ),
           'dias', (select coalesce(jsonb_agg(to_jsonb(l)), '[]'::jsonb)
                      from public.agenda_linhas(v_id, p_inicio, p_fim) l)
         )
    into r
    from public.perfis p
   where p.id = v_id;
  return r;
end;
$$;


-- "Pedir este dia no WhatsApp" a partir do link (o dono do link quer ser chamado)
create function public.whatsapp_por_codigo(p_codigo text)
returns table (nome text, whatsapp text)
language sql
stable
security definer
set search_path = ''
as $$
  select p.nome, p.whatsapp
    from public.links_agenda l
    join public.perfis p on p.id = l.perfil_id and p.onboarding_completo
   where p_codigo ~ '^[A-Za-z0-9_-]{10}$' and l.codigo = p_codigo and p.whatsapp is not null;
$$;


revoke execute on function public.agenda_do_musico(uuid, date, date) from public, anon;
revoke execute on function public.meu_link_agenda() from public, anon;
grant execute on function public.agenda_do_musico(uuid, date, date) to authenticated;
grant execute on function public.meu_link_agenda() to authenticated;

revoke execute on function public.agenda_compartilhada(text, date, date) from public;
revoke execute on function public.whatsapp_por_codigo(text) from public;
grant execute on function public.agenda_compartilhada(text, date, date) to anon, authenticated;
grant execute on function public.whatsapp_por_codigo(text) to anon, authenticated;
