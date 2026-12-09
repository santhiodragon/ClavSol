-- =====================================================================
-- Tá Livre? — Banco de dados completo do MVP (Supabase / PostgreSQL)
--
-- COMO USAR: no Supabase, abra "SQL Editor" > "New query", cole TODO
-- este arquivo e clique em "Run". Rode uma única vez.
--
-- Regras de segurança (LGPD) aplicadas aqui mesmo no banco:
--   * Só quem está logado lê dados. Visitantes anônimos não leem nada.
--   * Eventos e bloqueios são PRIVADOS: só o dono vê os detalhes.
--   * A busca e o minicalendário usam funções que devolvem apenas
--     "livre/ocupado", nunca local, cachê ou nome do evento.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. CIDADES (lista fixa da região, com coordenadas do centro da cidade)
--    Coordenadas aproximadas: servem só para calcular distância.
-- ---------------------------------------------------------------------
create table public.cidades (
  id   smallint generated always as identity primary key,
  nome text not null,
  uf   char(2) not null default 'SP',
  lat  double precision not null,
  lng  double precision not null,
  unique (nome, uf)
);

insert into public.cidades (nome, lat, lng) values
  ('Salto',                    -23.2003, -47.2869),
  ('Itu',                      -23.2642, -47.2992),
  ('Indaiatuba',               -23.0903, -47.2181),
  ('Sorocaba',                 -23.5015, -47.4526),
  ('Votorantim',               -23.5467, -47.4378),
  ('Campinas',                 -22.9056, -47.0608),
  ('Jundiaí',                  -23.1857, -46.8978),
  ('Cabreúva',                 -23.3075, -47.1331),
  ('Porto Feliz',              -23.2150, -47.5236),
  ('Elias Fausto',             -23.0428, -47.3736),
  ('Itupeva',                  -23.1531, -47.0578),
  ('Boituva',                  -23.2833, -47.6722),
  ('Iperó',                    -23.3503, -47.6886),
  ('Araçoiaba da Serra',       -23.5050, -47.6142),
  ('Salto de Pirapora',        -23.6489, -47.5733),
  ('Mairinque',                -23.5464, -47.1833),
  ('Alumínio',                 -23.5306, -47.2547),
  ('São Roque',                -23.5289, -47.1356),
  ('Tatuí',                    -23.3556, -47.8569),
  ('Cerquilho',                -23.1650, -47.7436),
  ('Tietê',                    -23.1019, -47.7144),
  ('Capivari',                 -22.9950, -47.5078),
  ('Monte Mor',                -22.9467, -47.3158),
  ('Sumaré',                   -22.8219, -47.2669),
  ('Hortolândia',              -22.8583, -47.2200),
  ('Valinhos',                 -22.9706, -46.9958),
  ('Vinhedo',                  -23.0297, -46.9750),
  ('Louveira',                 -23.0864, -46.9506),
  ('Americana',                -22.7392, -47.3311),
  ('Santa Bárbara d''Oeste',   -22.7539, -47.4136),
  ('Nova Odessa',              -22.7797, -47.2961),
  ('Paulínia',                 -22.7611, -47.1542),
  ('Jaguariúna',               -22.7056, -46.9858),
  ('Várzea Paulista',          -23.2114, -46.8283),
  ('Campo Limpo Paulista',     -23.2064, -46.7844);


-- ---------------------------------------------------------------------
-- 2. INSTRUMENTOS
-- ---------------------------------------------------------------------
create table public.instrumentos (
  id    smallint generated always as identity primary key,
  nome  text not null unique,
  ordem smallint not null default 100   -- ordem em que aparecem na tela
);

insert into public.instrumentos (nome, ordem) values
  ('Voz', 1), ('Violão', 2), ('Guitarra', 3), ('Baixo', 4), ('Bateria', 5),
  ('Percussão', 6), ('Teclado', 7), ('Piano', 8), ('Sanfona', 9),
  ('Cavaquinho', 10), ('Viola caipira', 11), ('Saxofone', 12),
  ('Trompete', 13), ('Trombone', 14), ('Flauta', 15), ('Violino', 16),
  ('Backing vocal', 17), ('DJ', 18);


-- ---------------------------------------------------------------------
-- 3. PERFIS (um por usuário, criado automaticamente no primeiro login)
-- ---------------------------------------------------------------------
create table public.perfis (
  id                   uuid primary key references auth.users(id) on delete cascade,
  nome                 text not null default '' check (char_length(nome) <= 80),
  foto_url             text check (foto_url is null or foto_url ~ '^https://'),
  -- WhatsApp no formato 55 + DDD + número (ex.: 5511987654321)
  whatsapp             text check (whatsapp is null or whatsapp ~ '^55[1-9][0-9][0-9]{8,9}$'),
  cidade_id            smallint references public.cidades(id),
  raio_km              smallint not null default 30 check (raio_km between 5 and 200),
  estilos              text[] not null default '{}' check (cardinality(estilos) <= 10),
  videos               text[] not null default '{}' check (cardinality(videos) <= 3),
  bio                  text check (bio is null or char_length(bio) <= 300),
  onboarding_completo  boolean not null default false,
  aceitou_termos_em    timestamptz,
  agenda_atualizada_em timestamptz,
  codigo_convite       text not null unique default substr(md5(gen_random_uuid()::text), 1, 8),
  convidado_por        uuid references public.perfis(id) on delete set null,
  criado_em            timestamptz not null default now(),
  atualizado_em        timestamptz not null default now(),
  -- Só pode marcar o cadastro como completo se os dados essenciais existirem
  constraint onboarding_exige_dados check (
    not onboarding_completo
    or (nome <> '' and whatsapp is not null and cidade_id is not null and aceitou_termos_em is not null)
  )
);


-- ---------------------------------------------------------------------
-- 4. INSTRUMENTOS DE CADA MÚSICO
-- ---------------------------------------------------------------------
create table public.perfil_instrumentos (
  perfil_id      uuid not null references public.perfis(id) on delete cascade,
  instrumento_id smallint not null references public.instrumentos(id),
  primary key (perfil_id, instrumento_id)
);
create index perfil_instrumentos_instrumento_idx on public.perfil_instrumentos (instrumento_id);


-- ---------------------------------------------------------------------
-- 5. EVENTOS (agenda pessoal — PRIVADO)
--    Qualquer evento não cancelado deixa o dia "ocupado" na busca.
-- ---------------------------------------------------------------------
create table public.eventos (
  id             uuid primary key default gen_random_uuid(),
  perfil_id      uuid not null default auth.uid() references public.perfis(id) on delete cascade,
  titulo         text not null check (char_length(titulo) between 1 and 100),
  data           date not null,
  hora_inicio    time,
  hora_fim       time,
  local          text check (char_length(local) <= 150),
  cidade_id      smallint references public.cidades(id),
  cache_centavos integer check (cache_centavos >= 0),   -- cachê em centavos (R$ 350,00 = 35000)
  status         text not null default 'confirmado'
                 check (status in ('confirmado', 'pendente', 'cancelado')),
  observacoes    text check (char_length(observacoes) <= 500),
  criado_em      timestamptz not null default now(),
  atualizado_em  timestamptz not null default now()
);
create index eventos_perfil_data_idx on public.eventos (perfil_id, data);


-- ---------------------------------------------------------------------
-- 6. BLOQUEIOS ("não pego freela nesse período" — PRIVADO)
-- ---------------------------------------------------------------------
create table public.bloqueios (
  id          uuid primary key default gen_random_uuid(),
  perfil_id   uuid not null default auth.uid() references public.perfis(id) on delete cascade,
  data_inicio date not null,
  data_fim    date not null,
  motivo      text check (char_length(motivo) <= 100),
  criado_em   timestamptz not null default now(),
  constraint periodo_valido check (data_fim >= data_inicio and data_fim - data_inicio <= 366)
);
create index bloqueios_perfil_idx on public.bloqueios (perfil_id, data_inicio, data_fim);


-- ---------------------------------------------------------------------
-- 7. MÉTRICAS (o que medir desde o dia 1)
-- ---------------------------------------------------------------------
create table public.metricas (
  id        bigint generated always as identity primary key,
  perfil_id uuid default auth.uid() references public.perfis(id) on delete set null,
  tipo      text not null check (tipo in (
              'busca', 'busca_sem_resultado', 'clique_whatsapp', 'ver_perfil', 'convite_enviado')),
  dados     jsonb not null default '{}' check (pg_column_size(dados) <= 2000),
  criado_em timestamptz not null default now()
);
create index metricas_tipo_data_idx on public.metricas (tipo, criado_em);


-- =====================================================================
-- FUNÇÕES E GATILHOS
-- =====================================================================

-- Atualiza a coluna "atualizado_em" sozinho
create or replace function public.tg_atualizado_em()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.atualizado_em := now();
  return new;
end;
$$;

create trigger perfis_atualizado_em before update on public.perfis
  for each row execute function public.tg_atualizado_em();
create trigger eventos_atualizado_em before update on public.eventos
  for each row execute function public.tg_atualizado_em();


-- Primeiro login → cria o perfil com nome e foto da conta Google
create or replace function public.tg_novo_usuario()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_foto text := new.raw_user_meta_data ->> 'avatar_url';
begin
  insert into public.perfis (id, nome, foto_url)
  values (
    new.id,
    left(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''), 80),
    case when v_foto like 'https://%' then v_foto end
  );
  return new;
end;
$$;

create trigger ao_criar_usuario after insert on auth.users
  for each row execute function public.tg_novo_usuario();


-- Qualquer mudança na agenda marca "agenda atualizada agora"
-- (é isso que gera o selo "agenda atualizada há X dias" na busca)
create or replace function public.tg_agenda_mexida()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.perfis
     set agenda_atualizada_em = now()
   where id = coalesce(new.perfil_id, old.perfil_id);
  return null;
end;
$$;

create trigger eventos_agenda_mexida after insert or update or delete on public.eventos
  for each row execute function public.tg_agenda_mexida();
create trigger bloqueios_agenda_mexida after insert or update or delete on public.bloqueios
  for each row execute function public.tg_agenda_mexida();


-- Botão "Minha agenda está em dia": renova o selo sem precisar mexer em nada
create or replace function public.confirmar_agenda()
returns void language sql security definer set search_path = '' as $$
  update public.perfis set agenda_atualizada_em = now() where id = auth.uid();
$$;


-- Distância em km entre dois pontos (fórmula de Haversine)
create or replace function public.distancia_km(lat1 float8, lng1 float8, lat2 float8, lng2 float8)
returns float8 language sql immutable set search_path = '' as $$
  select 6371 * 2 * asin(sqrt(
    power(sin(radians(lat2 - lat1) / 2), 2)
    + cos(radians(lat1)) * cos(radians(lat2)) * power(sin(radians(lng2 - lng1) / 2), 2)
  ));
$$;


-- BUSCA: músicos de um instrumento, livres numa data, perto de uma cidade.
-- Devolve só dados públicos. Ordem: agenda atualizada nos últimos 14 dias
-- primeiro, depois os mais próximos.
create or replace function public.buscar_disponiveis(
  p_instrumento_id smallint,
  p_data           date,
  p_cidade_id      smallint,
  p_raio_km        smallint default 40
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
  cross join lateral (select public.distancia_km(o.lat, o.lng, c.lat, c.lng) as km) d
  where auth.uid() is not null
    and p.onboarding_completo
    and p.id <> auth.uid()
    and exists (
      select 1 from public.perfil_instrumentos pi
       where pi.perfil_id = p.id and pi.instrumento_id = p_instrumento_id)
    and d.km <= least(p_raio_km, 300)   -- dentro do raio de quem procura
    and d.km <= p.raio_km               -- e o músico topa ir até lá
    and not exists (
      select 1 from public.eventos e
       where e.perfil_id = p.id and e.data = p_data and e.status <> 'cancelado')
    and not exists (
      select 1 from public.bloqueios b
       where b.perfil_id = p.id and p_data between b.data_inicio and b.data_fim)
  order by
    (p.agenda_atualizada_em >= now() - interval '14 days') desc nulls last,
    d.km,
    p.agenda_atualizada_em desc nulls last
  limit 50;
$$;


-- MINICALENDÁRIO do perfil: só as datas ocupadas, sem nenhum detalhe
create or replace function public.dias_ocupados(p_perfil_id uuid, p_inicio date, p_fim date)
returns setof date language sql stable security definer set search_path = '' as $$
  select distinct x.dia
  from (
    select e.data as dia
      from public.eventos e
     where e.perfil_id = p_perfil_id
       and e.status <> 'cancelado'
       and e.data between p_inicio and p_fim
    union
    select generate_series(greatest(b.data_inicio, p_inicio), least(b.data_fim, p_fim), interval '1 day')::date
      from public.bloqueios b
     where b.perfil_id = p_perfil_id
       and b.data_fim >= p_inicio
       and b.data_inicio <= p_fim
  ) x
  where auth.uid() is not null
    and p_fim >= p_inicio
    and p_fim - p_inicio <= 62
  order by x.dia;
$$;


-- =====================================================================
-- SEGURANÇA: Row Level Security (cada linha só para quem pode ver)
-- =====================================================================
alter table public.cidades             enable row level security;
alter table public.instrumentos        enable row level security;
alter table public.perfis              enable row level security;
alter table public.perfil_instrumentos enable row level security;
alter table public.eventos             enable row level security;
alter table public.bloqueios           enable row level security;
alter table public.metricas            enable row level security;

-- Listas fixas: qualquer usuário logado lê
create policy "logados leem cidades" on public.cidades
  for select to authenticated using (true);
create policy "logados leem instrumentos" on public.instrumentos
  for select to authenticated using (true);

-- Perfis: logados veem perfis com cadastro completo (e sempre o próprio)
create policy "logados veem perfis" on public.perfis
  for select to authenticated
  using (onboarding_completo or id = (select auth.uid()));
create policy "dono edita o proprio perfil" on public.perfis
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- Instrumentos do músico: todos logados veem; só o dono muda
create policy "logados veem instrumentos dos musicos" on public.perfil_instrumentos
  for select to authenticated using (true);
create policy "dono adiciona instrumento" on public.perfil_instrumentos
  for insert to authenticated with check (perfil_id = (select auth.uid()));
create policy "dono remove instrumento" on public.perfil_instrumentos
  for delete to authenticated using (perfil_id = (select auth.uid()));

-- Eventos e bloqueios: 100% privados
create policy "dono gerencia seus eventos" on public.eventos
  for all to authenticated
  using (perfil_id = (select auth.uid()))
  with check (perfil_id = (select auth.uid()));
create policy "dono gerencia seus bloqueios" on public.bloqueios
  for all to authenticated
  using (perfil_id = (select auth.uid()))
  with check (perfil_id = (select auth.uid()));

-- Métricas: o app só grava; ninguém lê pelo app (você lê pelo painel)
create policy "usuario registra metrica" on public.metricas
  for insert to authenticated with check (perfil_id = (select auth.uid()));


-- =====================================================================
-- PERMISSÕES (o que cada papel pode fazer)
-- =====================================================================

-- Visitante não logado (anon): nada
revoke all on all tables in schema public from anon;

-- Perfis: o usuário lê, mas só edita os campos permitidos.
-- (código de convite, data da agenda e foto não são editáveis pelo app)
revoke all on public.perfis from authenticated;
grant select on public.perfis to authenticated;
grant update (nome, whatsapp, cidade_id, raio_km, estilos, videos, bio,
              onboarding_completo, aceitou_termos_em)
  on public.perfis to authenticated;

-- Listas fixas: só leitura
revoke all on public.cidades, public.instrumentos from authenticated;
grant select on public.cidades, public.instrumentos to authenticated;

-- Eventos e bloqueios: o RLS limita cada usuário aos próprios registros
grant select, insert, update, delete on public.eventos, public.bloqueios to authenticated;

-- Instrumentos do músico: ler, adicionar e remover
revoke all on public.perfil_instrumentos from authenticated;
grant select, insert, delete on public.perfil_instrumentos to authenticated;

-- Métricas: só gravar
revoke all on public.metricas from authenticated;
grant insert (tipo, dados) on public.metricas to authenticated;

-- Funções: só usuários logados chamam; funções internas ninguém chama
revoke execute on function public.buscar_disponiveis(smallint, date, smallint, smallint) from public, anon;
revoke execute on function public.dias_ocupados(uuid, date, date) from public, anon;
revoke execute on function public.confirmar_agenda() from public, anon;
grant execute on function public.buscar_disponiveis(smallint, date, smallint, smallint) to authenticated;
grant execute on function public.dias_ocupados(uuid, date, date) to authenticated;
grant execute on function public.confirmar_agenda() to authenticated;

revoke execute on function public.tg_novo_usuario() from public, anon, authenticated;
revoke execute on function public.tg_agenda_mexida() from public, anon, authenticated;
revoke execute on function public.tg_atualizado_em() from public, anon, authenticated;
