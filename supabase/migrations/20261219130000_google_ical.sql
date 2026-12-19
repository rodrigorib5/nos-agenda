-- Integração com Google Agenda por iCal, nos dois sentidos, sem OAuth.
--  * Nós → Google: cada pessoa tem um link secreto (ics_token) que o Google Agenda assina.
--  * Google → Nós: cada pessoa cola o "endereço secreto no formato iCal" da agenda dela;
--    a função importar-google busca a cada 15 min e grava as ocorrências em external_events (só leitura).

create table public.integracoes (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  ics_token uuid not null default gen_random_uuid() unique,
  google_url text check (google_url is null or google_url ~ '^https://'),
  mostrar_titulos boolean not null default true,
  importado_em timestamptz,
  importados integer,
  erro text,
  updated_at timestamptz not null default now()
);

alter table public.integracoes enable row level security;
create policy "minha integração" on public.integracoes for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- Garante a linha e devolve o token (cria na primeira vez)
create or replace function public.minha_integracao()
returns public.integracoes
language plpgsql
security definer
set search_path = ''
as $$
declare r public.integracoes;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  insert into public.integracoes (user_id) values (auth.uid()) on conflict (user_id) do nothing;
  select * into r from public.integracoes where user_id = auth.uid();
  return r;
end;
$$;

-- Gera um link novo (o antigo para de funcionar)
create or replace function public.trocar_link_ical()
returns uuid
language sql
security definer
set search_path = ''
as $$
  update public.integracoes set ics_token = gen_random_uuid(), updated_at = now()
  where user_id = auth.uid()
  returning ics_token
$$;

revoke execute on function public.minha_integracao() from anon, public;
revoke execute on function public.trocar_link_ical() from anon, public;
grant execute on function public.minha_integracao() to authenticated;
grant execute on function public.trocar_link_ical() to authenticated;

-- Ocorrências vindas do Google (já expandidas), só leitura para o lar
create table public.external_events (
  id text primary key,
  household_id uuid not null references public.households (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  owner smallint not null check (owner in (1, 2)),
  title text not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  all_day boolean not null default false,
  location text
);
create index external_events_lar on public.external_events (household_id, starts_at);
create index external_events_user on public.external_events (user_id);

alter table public.external_events enable row level security;
create policy "ver eventos externos do lar" on public.external_events for select to authenticated
  using (household_id = public.my_household());

select cron.schedule(
  'nos-importar-google',
  '*/15 * * * *',
  $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url') || '/functions/v1/importar-google',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000
  )
  where exists (select 1 from vault.decrypted_secrets where name = 'cron_secret');
  $$
);
