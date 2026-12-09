-- =====================================================================
-- Tá Livre? — Excluir a própria conta (LGPD) sem chave secreta no app.
-- (Já aplicado no seu projeto. Só rode se criar um projeto novo,
--  depois do 001_inicial.sql.)
-- Apaga o usuário; o banco apaga em cascata perfil, instrumentos,
-- eventos e bloqueios.
-- =====================================================================
create or replace function public.excluir_minha_conta()
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'Usuário não autenticado';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke execute on function public.excluir_minha_conta() from public, anon;
grant execute on function public.excluir_minha_conta() to authenticated;
