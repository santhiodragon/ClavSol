-- =====================================================================
-- 010 — Avisos no celular (Web Push), lembretes e chamada urgente
-- =====================================================================
-- Nada disso é acessado direto pelo app: tudo passa por funções que
-- conferem quem está pedindo. Os "endereços" de aviso de cada pessoa
-- nunca são mostrados para outros usuários.

-- Um registro por celular/navegador que ativou os avisos
create table public.push_inscricoes (
  id         uuid primary key default gen_random_uuid(),
  perfil_id  uuid not null references public.perfis(id) on delete cascade,
  endpoint   text not null unique check (endpoint ~ '^https://' and char_length(endpoint) <= 1000),
  p256dh     text not null check (p256dh ~ '^[A-Za-z0-9_-]{20,200}$'),
  auth       text not null check (auth ~ '^[A-Za-z0-9_-]{8,100}$'),
  criado_em  timestamptz not null default now()
);
create index push_inscricoes_perfil_idx on public.push_inscricoes (perfil_id);

-- Lembretes já enviados (para nunca mandar o mesmo duas vezes)
create table public.notificacoes_enviadas (
  perfil_id  uuid not null references public.perfis(id) on delete cascade,
  tipo       text not null check (tipo in ('vespera', 'agenda')),
  chave      text not null,
  enviado_em timestamptz not null default now(),
  primary key (perfil_id, tipo, chave)
);

-- Chamadas urgentes feitas (limite por dia e, no futuro, cobrança)
create table public.chamadas (
  id             uuid primary key default gen_random_uuid(),
  solicitante_id uuid not null references public.perfis(id) on delete cascade,
  instrumento_id smallint not null references public.instrumentos(id),
  data           date not null,
  cidade_id      smallint not null references public.cidades(id),
  destinatarios  integer not null,
  criado_em      timestamptz not null default now()
);
create index chamadas_solicitante_idx on public.chamadas (solicitante_id, criado_em);

-- Sem acesso direto (RLS ligado e sem regras = ninguém lê nem grava)
alter table public.push_inscricoes enable row level security;
alter table public.notificacoes_enviadas enable row level security;
alter table public.chamadas enable row level security;
revoke all on public.push_inscricoes, public.notificacoes_enviadas, public.chamadas from anon, authenticated;


-- ---------------------------------------------------------------------
-- Usuário: ligar/desligar avisos neste celular
-- ---------------------------------------------------------------------
create function public.salvar_inscricao_push(p_endpoint text, p_p256dh text, p_auth text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'sem login';
  end if;
  -- Mesmo celular com outra conta: o aviso passa a ser da conta atual
  delete from public.push_inscricoes where endpoint = p_endpoint;
  insert into public.push_inscricoes (perfil_id, endpoint, p256dh, auth)
  values (auth.uid(), p_endpoint, p_p256dh, p_auth);
  -- No máximo 10 aparelhos por pessoa (apaga os mais antigos)
  delete from public.push_inscricoes
   where perfil_id = auth.uid()
     and id not in (select id from public.push_inscricoes where perfil_id = auth.uid()
                     order by criado_em desc limit 10);
end;
$$;

create function public.remover_inscricao_push(p_endpoint text)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.push_inscricoes where endpoint = p_endpoint and perfil_id = auth.uid();
$$;


-- ---------------------------------------------------------------------
-- Chamada urgente: o servidor de avisos pergunta "quem eu posso avisar?"
-- Refaz a busca com o login de quem chamou (só vai para quem está livre
-- de verdade), respeita o limite de 3 chamadas por dia e 30 músicos.
-- Devolve só os ids — os endereços de aviso ficam escondidos.
-- ---------------------------------------------------------------------
create function public.preparar_chamada(
  p_instrumento_id smallint,
  p_data           date,
  p_cidade_id      smallint,
  p_raio_km        smallint,
  p_hora_inicio    time default null,
  p_hora_fim       time default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_eu      public.perfis%rowtype;
  v_hoje    date := (now() at time zone 'America/Sao_Paulo')::date;
  v_ids     uuid[];
  v_chamada uuid;
begin
  select * into v_eu from public.perfis where id = auth.uid();
  if v_eu.id is null or not v_eu.onboarding_completo then
    return jsonb_build_object('erro', 'perfil');
  end if;
  if p_data is null or p_data < v_hoje or p_data > v_hoje + 90 then
    return jsonb_build_object('erro', 'data');
  end if;
  if (select count(*) from public.chamadas
       where solicitante_id = v_eu.id and criado_em > now() - interval '1 day') >= 3 then
    return jsonb_build_object('erro', 'limite');
  end if;

  select array_agg(b.id) into v_ids
    from (
      select d.id
        from public.buscar_disponiveis(p_instrumento_id, p_data, p_cidade_id, p_raio_km, p_hora_inicio, p_hora_fim) d
       where exists (select 1 from public.push_inscricoes s where s.perfil_id = d.id)
       limit 30
    ) b;

  if coalesce(cardinality(v_ids), 0) = 0 then
    return jsonb_build_object('destinatarios', '[]'::jsonb);
  end if;

  insert into public.chamadas (solicitante_id, instrumento_id, data, cidade_id, destinatarios)
  values (v_eu.id, p_instrumento_id, p_data, p_cidade_id, cardinality(v_ids))
  returning id into v_chamada;

  return jsonb_build_object(
    'chamada_id', v_chamada,
    'destinatarios', to_jsonb(v_ids),
    'solicitante_id', v_eu.id,
    'nome', split_part(v_eu.nome, ' ', 1),
    'instrumento', (select nome from public.instrumentos where id = p_instrumento_id),
    'cidade', (select nome from public.cidades where id = p_cidade_id),
    'dias', p_data - v_hoje,
    'data', to_char(p_data, 'DD/MM'),
    'hora', case when p_hora_inicio is null then null
                 else replace(to_char(p_hora_inicio, 'HH24"h"MI'), 'h00', 'h') end
  );
end;
$$;


-- ---------------------------------------------------------------------
-- Só o servidor de avisos (chave secreta) usa as funções abaixo
-- ---------------------------------------------------------------------

-- Endereços de aviso de uma lista de pessoas
create function public.inscricoes_de(p_perfis uuid[])
returns table (perfil_id uuid, endpoint text, p256dh text, auth text)
language sql
stable
security definer
set search_path = ''
as $$
  select s.perfil_id, s.endpoint, s.p256dh, s.auth
    from public.push_inscricoes s
   where s.perfil_id = any (p_perfis);
$$;

-- Apaga endereços que o celular já desativou (resposta 404/410)
create function public.remover_inscricoes_mortas(p_endpoints text[])
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.push_inscricoes where endpoint = any (p_endpoints);
$$;

-- Lembretes do dia. Marca como enviado ANTES de mandar (se rodar duas
-- vezes no mesmo dia, ninguém recebe repetido).
--  - "vespera": tem show amanhã
--  - "agenda": toda segunda, para quem não mexe na agenda há 7+ dias
create function public.reivindicar_lembretes()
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


-- Permissões: usuário logado só liga/desliga e pede chamada
revoke execute on function public.salvar_inscricao_push(text, text, text) from public, anon;
revoke execute on function public.remover_inscricao_push(text) from public, anon;
revoke execute on function public.preparar_chamada(smallint, date, smallint, smallint, time, time) from public, anon;
grant execute on function public.salvar_inscricao_push(text, text, text) to authenticated;
grant execute on function public.remover_inscricao_push(text) to authenticated;
grant execute on function public.preparar_chamada(smallint, date, smallint, smallint, time, time) to authenticated;

revoke execute on function public.inscricoes_de(uuid[]) from public, anon, authenticated;
revoke execute on function public.remover_inscricoes_mortas(text[]) from public, anon, authenticated;
revoke execute on function public.reivindicar_lembretes() from public, anon, authenticated;
grant execute on function public.inscricoes_de(uuid[]) to service_role;
grant execute on function public.remover_inscricoes_mortas(text[]) to service_role;
grant execute on function public.reivindicar_lembretes() to service_role;
