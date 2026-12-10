-- =====================================================================
-- 011 — Chaves dos avisos e lembrete diário automático
-- =====================================================================
-- Segurança: nenhuma senha passa pelo código nem pelo chat.
--  - As chaves dos avisos (VAPID) são criadas DENTRO do Supabase pelo
--    próprio servidor de avisos e guardadas no cofre (Vault).
--  - A senha do agendamento é sorteada aqui dentro e também fica no cofre.

create extension if not exists pg_net;
create extension if not exists pg_cron;

-- Senha do agendamento (sorteada no banco, ninguém vê)
select vault.create_secret(
  encode(extensions.gen_random_bytes(32), 'hex'),
  'cron_notificar',
  'Senha que o lembrete diário usa para chamar o servidor de avisos'
);

create function public.conferir_segredo_cron(p_segredo text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from vault.decrypted_secrets
     where name = 'cron_notificar' and decrypted_secret = p_segredo
  );
$$;

-- Chaves dos avisos: guardadas uma única vez (nunca sobrescreve)
create function public.guardar_chaves_push(p_publica text, p_privada text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from vault.secrets where name = 'vapid_privada') then
    return;
  end if;
  perform vault.create_secret(p_privada, 'vapid_privada', 'Chave privada dos avisos no celular');
  perform vault.create_secret(p_publica, 'vapid_publica', 'Chave pública dos avisos no celular');
end;
$$;

create function public.chaves_push()
returns table (publica text, privada text)
language sql
stable
security definer
set search_path = ''
as $$
  select (select decrypted_secret from vault.decrypted_secrets where name = 'vapid_publica'),
         (select decrypted_secret from vault.decrypted_secrets where name = 'vapid_privada');
$$;

revoke execute on function public.conferir_segredo_cron(text) from public, anon, authenticated;
revoke execute on function public.guardar_chaves_push(text, text) from public, anon, authenticated;
revoke execute on function public.chaves_push() from public, anon, authenticated;
grant execute on function public.conferir_segredo_cron(text) to service_role;
grant execute on function public.guardar_chaves_push(text, text) to service_role;
grant execute on function public.chaves_push() to service_role;

-- Todo dia às 10h (horário de Brasília = 13h UTC): lembretes
select cron.schedule(
  'lembretes-diarios',
  '0 13 * * *',
  $job$
  select net.http_post(
    url     := 'https://dsiibgpwwtblamynsdzj.supabase.co/functions/v1/notificar',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-segredo', (select decrypted_secret from vault.decrypted_secrets where name = 'cron_notificar')
    ),
    body    := '{"acao":"lembretes"}'::jsonb
  );
  $job$
);
