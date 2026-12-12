-- =====================================================================
-- 016 — Link da agenda com o nome do músico (para a bio do Instagram)
-- =====================================================================
-- Além do código aleatório (/m/AbC12xYz-_), o músico pode escolher um
-- apelido: /m/santhiago. Quem escolhe um apelido está tornando a agenda
-- fácil de achar (é a ideia: link na bio). Mostra o mesmo de sempre:
-- só horários ocupados, nunca nome do show, local ou cachê.

alter table public.links_agenda
  add column apelido text unique
  check (apelido ~ '^[a-z0-9][a-z0-9._]{2,29}$');

-- Endereços que não podem virar apelido
create function public.apelido_reservado(p text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select p in ('agenda', 'buscar', 'perfil', 'entrar', 'painel', 'admin', 'confirmar', 'musico',
               'chamar', 'insta', 'auth', 'privacidade', 'onboarding', 'talivre', 'ta.livre',
               'suporte', 'ajuda', 'contato', 'api', 'app', 'www', 'story');
$$;

-- O meu link: código (sempre) + apelido (se escolhi). Cria o código na 1ª vez.
create function public.meu_link_agenda_completo()
returns table (codigo text, apelido text)
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.meu_link_agenda();
  return query select l.codigo, l.apelido from public.links_agenda l where l.perfil_id = auth.uid();
end;
$$;

-- Escolher (ou tirar, com vazio) o apelido do link
create function public.definir_apelido_agenda(p_apelido text)
returns text -- 'ok' | 'invalido' | 'em_uso'
language plpgsql
security definer
set search_path = ''
as $$
declare
  v text := lower(trim(coalesce(p_apelido, '')));
begin
  if auth.uid() is null then
    raise exception 'sem login';
  end if;
  perform public.meu_link_agenda(); -- garante a linha
  if v = '' then
    update public.links_agenda set apelido = null where perfil_id = auth.uid();
    return 'ok';
  end if;
  if v !~ '^[a-z0-9][a-z0-9._]{2,29}$' or public.apelido_reservado(v) then
    return 'invalido';
  end if;
  if exists (select 1 from public.links_agenda
              where (apelido = v or codigo = v) and perfil_id <> auth.uid()) then
    return 'em_uso';
  end if;
  update public.links_agenda set apelido = v where perfil_id = auth.uid();
  return 'ok';
exception when unique_violation then
  return 'em_uso';
end;
$$;

-- Acha o dono do link pelo código OU pelo apelido (uso interno)
create function public.perfil_do_link(p_link text)
returns uuid
language sql
stable
set search_path = ''
as $$
  select l.perfil_id
    from public.links_agenda l
    join public.perfis pf on pf.id = l.perfil_id and pf.onboarding_completo
   where p_link ~ '^[A-Za-z0-9_.-]{3,30}$'
     and (l.codigo = p_link or l.apelido = lower(p_link))
   order by (l.codigo = p_link) desc
   limit 1;
$$;
revoke execute on function public.perfil_do_link(text) from public, anon, authenticated;

-- As funções do visitante passam a aceitar o apelido também
create or replace function public.agenda_compartilhada(p_codigo text, p_inicio date, p_fim date)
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
  if p_codigo is null or p_fim < p_inicio or p_fim - p_inicio > 62 then
    return null;
  end if;
  v_id := public.perfil_do_link(p_codigo);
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

create or replace function public.whatsapp_por_codigo(p_codigo text)
returns table (nome text, whatsapp text)
language sql
stable
security definer
set search_path = ''
as $$
  select p.nome, p.whatsapp
    from public.perfis p
   where p.id = public.perfil_do_link(p_codigo) and p.whatsapp is not null;
$$;

revoke execute on function public.apelido_reservado(text) from public, anon;
revoke execute on function public.meu_link_agenda_completo() from public, anon;
revoke execute on function public.definir_apelido_agenda(text) from public, anon;
grant execute on function public.meu_link_agenda_completo() to authenticated;
grant execute on function public.definir_apelido_agenda(text) to authenticated;
