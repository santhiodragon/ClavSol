-- 012 — Extensão pg_net fora do schema público (recomendação de segurança do Supabase)
drop extension if exists pg_net;
create extension pg_net schema extensions;
