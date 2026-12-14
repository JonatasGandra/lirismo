-- Lirismo — notificações do app (Web Push)
-- Rodar uma vez no Supabase: SQL Editor → New query → colar → Run.
--
-- Cada aparelho que ativa os avisos no app guarda aqui a sua "inscrição":
-- o endereço do serviço de push (Google, Apple, Mozilla, Microsoft) e as duas
-- chaves que cifram a mensagem. Visitantes não leem nem escrevem a tabela:
-- só chamam as duas funções abaixo. O autor (logado) lê as inscrições para
-- enviar o aviso e apaga as que o serviço diz que expiraram.

create table public.push_subscriptions (
  endpoint      text primary key,
  p256dh        text not null,
  auth          text not null,
  user_agent    text,
  created_at    timestamptz not null default now(),
  last_seen_at  timestamptz not null default now(),
  -- só serviços de push conhecidos (o servidor faz POST nesse endereço)
  constraint push_endpoint_valido check (
    char_length(endpoint) <= 1024
    and endpoint ~ '^https://([a-z0-9-]+\.)*(googleapis\.com|mozilla\.com|push\.apple\.com|notify\.windows\.com)/'
  ),
  constraint push_chaves_validas check (
    p256dh ~ '^[A-Za-z0-9_-]{80,100}={0,2}$' and auth ~ '^[A-Za-z0-9_-]{16,32}={0,2}$'
  )
);

alter table public.push_subscriptions enable row level security;

create policy "autor le inscricoes" on public.push_subscriptions
  for select to authenticated using (true);
create policy "autor apaga inscricoes" on public.push_subscriptions
  for delete to authenticated using (true);

-- Ativar os avisos (ou renovar a inscrição do mesmo aparelho).
create function public.push_subscribe(p_endpoint text, p_p256dh text, p_auth text, p_user_agent text default null)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.push_subscriptions (endpoint, p256dh, auth, user_agent)
  values (p_endpoint, p_p256dh, p_auth, left(p_user_agent, 300))
  on conflict (endpoint) do update
    set p256dh = excluded.p256dh,
        auth = excluded.auth,
        user_agent = excluded.user_agent,
        last_seen_at = now();
$$;

-- Desativar os avisos (quem tem o endereço da própria inscrição).
create function public.push_unsubscribe(p_endpoint text)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.push_subscriptions where endpoint = p_endpoint;
$$;

revoke all on function public.push_subscribe(text, text, text, text) from public;
revoke all on function public.push_unsubscribe(text) from public;
grant execute on function public.push_subscribe(text, text, text, text) to anon, authenticated;
grant execute on function public.push_unsubscribe(text) to anon, authenticated;
