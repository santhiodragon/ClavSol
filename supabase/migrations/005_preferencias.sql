-- =====================================================================
-- 005 — Preferências pessoais (só o dono da conta vê e altera)
-- Hoje: o instrumento que toca o som de "show confirmado".
-- Fica fora da tabela perfis porque perfis é lida por outros músicos
-- (busca e perfil público); aqui ninguém além do dono enxerga.
-- =====================================================================

create table public.preferencias (
  perfil_id          uuid primary key references public.perfis(id) on delete cascade,
  som_instrumento_id smallint references public.instrumentos(id) on delete set null,
  atualizado_em      timestamptz not null default now()
);

alter table public.preferencias enable row level security;

create policy "preferencias: dono lê"
  on public.preferencias for select to authenticated
  using (perfil_id = (select auth.uid()));

create policy "preferencias: dono cria"
  on public.preferencias for insert to authenticated
  with check (perfil_id = (select auth.uid()));

create policy "preferencias: dono altera"
  on public.preferencias for update to authenticated
  using (perfil_id = (select auth.uid()))
  with check (perfil_id = (select auth.uid()));

-- Projetos novos do Supabase não dão permissão nas tabelas por padrão
grant select, insert, update on public.preferencias to authenticated;
