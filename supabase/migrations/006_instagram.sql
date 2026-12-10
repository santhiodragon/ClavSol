-- =====================================================================
-- 006 — Instagram no perfil (opcional)
-- Guarda só o nome de usuário (sem @, sem link), ex.: "santhi.music".
-- Fica visível para músicos logados, como o resto do perfil.
-- =====================================================================

alter table public.perfis
  add column instagram text
  check (instagram is null or instagram ~ '^[a-z0-9._]{1,30}$');

-- O próprio usuário pode editar (leitura já vem do "grant select" da tabela)
grant update (instagram) on public.perfis to authenticated;
