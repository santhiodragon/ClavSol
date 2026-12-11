-- =====================================================================
-- 013 — "Deu certo?": trabalhos fechados pelo app, confirmados pelos dois
-- =====================================================================
-- Como funciona:
--  1. Alguém busca um músico para uma data e toca em "Chamar no WhatsApp"
--     → fica registrado um CONTATO (quem chamou, quem foi chamado, a data).
--  2. No dia seguinte à data, os dois recebem a pergunta "Deu certo?"
--     (aviso no celular às 10h + cartão na Agenda).
--  3. Se OS DOIS disserem que sim, soma 1 trabalho no perfil de cada um.
--     Se um disser que não, a pergunta some para o outro.

create table public.contatos (
  id                   uuid primary key default gen_random_uuid(),
  solicitante_id       uuid not null references public.perfis(id) on delete cascade,
  musico_id            uuid not null references public.perfis(id) on delete cascade,
  data_trabalho        date not null,
  instrumento          text check (char_length(instrumento) <= 40),
  criado_em            timestamptz not null default now(),
  resposta_solicitante boolean,
  resposta_musico      boolean,
  confirmado_em        timestamptz,
  unique (solicitante_id, musico_id, data_trabalho),
  check (solicitante_id <> musico_id)
);
create index contatos_musico_idx on public.contatos (musico_id, data_trabalho);
create index contatos_data_idx on public.contatos (data_trabalho);

alter table public.contatos enable row level security;
revoke all on public.contatos from anon, authenticated;

-- Lembrete do dia seguinte entra na lista de lembretes
alter table public.notificacoes_enviadas drop constraint notificacoes_enviadas_tipo_check;
alter table public.notificacoes_enviadas add constraint notificacoes_enviadas_tipo_check
  check (tipo in ('vespera', 'agenda', 'deu_certo'));


-- Registra o contato (chamado ao tocar em "Chamar no WhatsApp")
create function public.registrar_contato(p_musico uuid, p_data date, p_instrumento text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  if auth.uid() is null or p_musico is null or p_musico = auth.uid() then
    return;
  end if;
  if p_data is null or p_data < v_hoje - 1 or p_data > v_hoje + 120 then
    return;
  end if;
  if not exists (select 1 from public.perfis where id = p_musico and onboarding_completo) then
    return;
  end if;
  -- Anti-abuso: no máximo 30 contatos novos por dia
  if (select count(*) from public.contatos
       where solicitante_id = auth.uid() and criado_em > now() - interval '1 day') >= 30 then
    return;
  end if;
  insert into public.contatos (solicitante_id, musico_id, data_trabalho, instrumento)
  values (auth.uid(), p_musico, p_data, left(p_instrumento, 40))
  on conflict do nothing;
end;
$$;


-- Perguntas "Deu certo?" esperando a MINHA resposta (data já passou,
-- até 14 dias atrás, e o outro lado não disse "não")
create function public.contatos_pendentes()
returns table (
  id uuid, papel text, outro_id uuid, outro_nome text, outro_foto text,
  data_trabalho date, instrumento text
)
language sql
stable
security definer
set search_path = ''
as $$
  with hoje as (select (now() at time zone 'America/Sao_Paulo')::date as d)
  select c.id,
         case when c.solicitante_id = auth.uid() then 'solicitante' else 'musico' end,
         o.id, o.nome, o.foto_url, c.data_trabalho, c.instrumento
    from public.contatos c
    cross join hoje
    join public.perfis o
      on o.id = case when c.solicitante_id = auth.uid() then c.musico_id else c.solicitante_id end
   where auth.uid() in (c.solicitante_id, c.musico_id)
     and c.confirmado_em is null
     and c.data_trabalho < hoje.d
     and c.data_trabalho >= hoje.d - 14
     and (
       (c.solicitante_id = auth.uid() and c.resposta_solicitante is null and coalesce(c.resposta_musico, true))
       or
       (c.musico_id = auth.uid() and c.resposta_musico is null and coalesce(c.resposta_solicitante, true))
     )
   order by c.data_trabalho desc, o.nome;
$$;


-- Responde "fechou" (true) ou "não rolou" (false).
-- Os dois disseram sim → soma 1 trabalho para cada um.
create function public.responder_contato(p_id uuid, p_fechou boolean)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v public.contatos%rowtype;
begin
  select * into v from public.contatos where id = p_id for update;
  if v.id is null or auth.uid() not in (v.solicitante_id, v.musico_id) or p_fechou is null then
    return jsonb_build_object('erro', 'nao_encontrado');
  end if;
  if v.confirmado_em is not null then
    return jsonb_build_object('confirmado', true);
  end if;

  if v.solicitante_id = auth.uid() then
    update public.contatos set resposta_solicitante = p_fechou where id = p_id returning * into v;
  else
    update public.contatos set resposta_musico = p_fechou where id = p_id returning * into v;
  end if;

  if v.resposta_solicitante and v.resposta_musico then
    update public.contatos set confirmado_em = now() where id = p_id;
    update public.perfis
       set trabalhos_confirmados = trabalhos_confirmados + 1
     where id in (v.solicitante_id, v.musico_id);
    return jsonb_build_object('confirmado', true);
  end if;
  return jsonb_build_object('confirmado', false, 'esperando_outro', p_fechou);
end;
$$;


-- Lembretes do dia: agora com o "Deu certo?" do dia seguinte
create or replace function public.reivindicar_lembretes()
returns table (destinatario uuid, titulo text, corpo text, url text, etiqueta text)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_hoje   date := (now() at time zone 'America/Sao_Paulo')::date;
  v_amanha date := v_hoje + 1;
begin
  return query
  with candidatos as (
    select e.perfil_id as pid,
           'vespera'::text as tp,
           v_amanha::text as ch,
           '🎸 Amanhã tem show!'::text as tit,
           case when count(*) = 1 then
             (array_agg(concat_ws(' · ', e.titulo,
                replace(to_char(e.hora_inicio, 'HH24"h"MI'), 'h00', 'h'),
                coalesce(e.local, c.nome))))[1]
           else 'Você tem ' || count(*) || ' shows amanhã. Confira os horários.'
           end as cp,
           '/agenda?mes=' || to_char(v_amanha, 'YYYY-MM') || '&dia=' || v_amanha::text as u
      from public.eventos e
      left join public.cidades c on c.id = e.cidade_id
     where e.data = v_amanha
       and e.status <> 'cancelado'
       and exists (select 1 from public.push_inscricoes s where s.perfil_id = e.perfil_id)
     group by e.perfil_id
    union all
    select p.id, 'agenda', v_hoje::text,
           '📅 Sua agenda tá em dia?',
           'Confirme suas datas pra aparecer certinho quando alguém precisar de você.',
           '/agenda'
      from public.perfis p
     where extract(isodow from v_hoje) = 1
       and p.onboarding_completo
       and (p.agenda_atualizada_em is null or p.agenda_atualizada_em < now() - interval '7 days')
       and exists (select 1 from public.push_inscricoes s where s.perfil_id = p.id)
    union all
    select x.pid, 'deu_certo', v_hoje::text,
           '🤝 Deu certo ontem?',
           case when count(*) = 1 then max(x.frase)
                else 'Você tem ' || count(*) || ' trabalhos pra confirmar. Leva 5 segundos.' end,
           '/confirmar'
      from (
        select c.solicitante_id as pid,
               'Você chamou ' || split_part(m.nome, ' ', 1) || ' pelo app. Fechou? Confirme pra contar no perfil dos dois.' as frase
          from public.contatos c
          join public.perfis m on m.id = c.musico_id
         where c.data_trabalho = v_hoje - 1 and c.resposta_solicitante is null
           and coalesce(c.resposta_musico, true)
        union all
        select c.musico_id,
               split_part(s.nome, ' ', 1) || ' te chamou pelo app pra ontem. Rolou? Confirme pra contar no seu perfil.'
          from public.contatos c
          join public.perfis s on s.id = c.solicitante_id
         where c.data_trabalho = v_hoje - 1 and c.resposta_musico is null
           and coalesce(c.resposta_solicitante, true)
      ) x
     where exists (select 1 from public.push_inscricoes s where s.perfil_id = x.pid)
     group by x.pid
  ),
  novos as (
    insert into public.notificacoes_enviadas (perfil_id, tipo, chave)
    select pid, tp, ch from candidatos
    on conflict do nothing
    returning perfil_id, tipo, chave
  )
  select c.pid, c.tit, c.cp, c.u, c.tp || '-' || c.ch
    from candidatos c
    join novos n on n.perfil_id = c.pid and n.tipo = c.tp and n.chave = c.ch;
end;
$$;

revoke execute on function public.registrar_contato(uuid, date, text) from public, anon;
revoke execute on function public.contatos_pendentes() from public, anon;
revoke execute on function public.responder_contato(uuid, boolean) from public, anon;
grant execute on function public.registrar_contato(uuid, date, text) to authenticated;
grant execute on function public.contatos_pendentes() to authenticated;
grant execute on function public.responder_contato(uuid, boolean) to authenticated;
-- (reivindicar_lembretes mantém as permissões: só o servidor de avisos)
