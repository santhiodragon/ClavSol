-- =====================================================================
-- Tá Livre? — Permissões da agenda (já aplicado no seu projeto).
-- Projetos Supabase novos não dão mais permissão automática nas tabelas,
-- então liberamos de forma explícita. O RLS continua garantindo que
-- cada usuário só vê e mexe nos PRÓPRIOS eventos e bloqueios.
-- =====================================================================
grant select, insert, update, delete on public.eventos, public.bloqueios to authenticated;

-- Higiene: ninguém pelo app precisa de TRUNCATE/REFERENCES/TRIGGER.
revoke truncate, references, trigger on all tables in schema public from anon, authenticated;
