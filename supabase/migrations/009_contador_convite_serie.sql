-- =====================================================================
-- 009 — Contador do cachê, shows que repetem e convite
-- =====================================================================

-- Shows: "já recebi o cachê" e o grupo de shows que se repetem
alter table public.eventos
  add column recebido boolean not null default false,
  add column serie_id uuid;
create index eventos_serie_idx on public.eventos (serie_id) where serie_id is not null;
-- (permissões: a tabela já é liberada para o dono; as colunas novas entram juntas)

-- Convite: quem acabou de entrar pelo link de alguém fica marcado como
-- "convidado por" essa pessoa. Só vale para conta criada há menos de 1 dia
-- e nunca sobrescreve (ninguém "rouba" convidado depois).
create function public.registrar_convite(p_codigo text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_quem uuid;
begin
  if auth.uid() is null or p_codigo is null or p_codigo !~ '^[0-9a-f]{8}$' then
    return false;
  end if;
  select id into v_quem from public.perfis where codigo_convite = p_codigo;
  if v_quem is null or v_quem = auth.uid() then
    return false;
  end if;
  update public.perfis
     set convidado_por = v_quem
   where id = auth.uid()
     and convidado_por is null
     and criado_em > now() - interval '1 day';
  return found;
end;
$$;

-- Quantos músicos a pessoa já trouxe (só cadastros completos)
create function public.meus_convidados()
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::integer from public.perfis
   where convidado_por = auth.uid() and onboarding_completo;
$$;

revoke execute on function public.registrar_convite(text), public.meus_convidados() from public, anon;
grant execute on function public.registrar_convite(text), public.meus_convidados() to authenticated;
