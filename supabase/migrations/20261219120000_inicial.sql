-- Nós: agenda e listas de um casal (um lar, no máximo duas pessoas)

create table public.households (
  id uuid primary key default gen_random_uuid(),
  invite_code text not null unique,
  created_at timestamptz not null default now()
);

create table public.members (
  user_id uuid primary key references auth.users (id) on delete cascade,
  household_id uuid not null references public.households (id) on delete cascade,
  slot smallint not null check (slot in (1, 2)),
  display_name text not null check (char_length(display_name) between 1 and 40),
  updated_at timestamptz not null default now(),
  unique (household_id, slot)
);

-- Lar do usuário atual (security definer evita recursão nas políticas de members)
create or replace function public.my_household()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select household_id from public.members where user_id = auth.uid()
$$;

create table public.events (
  id uuid primary key,
  household_id uuid not null default public.my_household() references public.households (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  owner smallint check (owner in (1, 2)), -- null = dos dois
  starts_at timestamptz not null,
  ends_at timestamptz,
  all_day boolean not null default false,
  location text,
  notes text,
  repeat text not null default 'none' check (repeat in ('none', 'daily', 'weekly', 'monthly', 'yearly')),
  repeat_until date,
  exdates date[] not null default '{}',
  reminder_minutes integer check (reminder_minutes between 0 and 10080),
  deleted boolean not null default false,
  created_by uuid default auth.uid(),
  updated_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index events_household_updated on public.events (household_id, updated_at);
create index events_reminders on public.events (starts_at) where reminder_minutes is not null and not deleted;

create table public.items (
  id uuid primary key,
  household_id uuid not null default public.my_household() references public.households (id) on delete cascade,
  list text not null check (list in ('compras', 'casa')),
  title text not null check (char_length(title) between 1 and 200),
  done boolean not null default false,
  deleted boolean not null default false,
  created_by uuid default auth.uid(),
  updated_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index items_household_updated on public.items (household_id, updated_at);

create table public.push_subscriptions (
  endpoint text primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

-- Usado só pela função de lembretes (service role), para não avisar duas vezes
create table public.reminders_sent (
  event_id uuid not null references public.events (id) on delete cascade,
  occurrence_start timestamptz not null,
  sent_at timestamptz not null default now(),
  primary key (event_id, occurrence_start)
);

-- updated_at / updated_by sempre carimbados pelo servidor
create or replace function public.touch()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  if auth.uid() is not null then
    new.updated_by := auth.uid();
  end if;
  return new;
end;
$$;

create trigger events_touch before insert or update on public.events for each row execute function public.touch();
create trigger items_touch before insert or update on public.items for each row execute function public.touch();

create or replace function public.touch_member()
returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end; $$;
create trigger members_touch before update on public.members for each row execute function public.touch_member();

-- RLS
alter table public.households enable row level security;
alter table public.members enable row level security;
alter table public.events enable row level security;
alter table public.items enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.reminders_sent enable row level security;

create policy "ver meu lar" on public.households for select to authenticated using (id = public.my_household());

create policy "ver membros do meu lar" on public.members for select to authenticated using (household_id = public.my_household());
create policy "editar meu nome" on public.members for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid() and household_id = public.my_household());

create policy "eventos do lar" on public.events for all to authenticated
  using (household_id = public.my_household())
  with check (household_id = public.my_household());

create policy "itens do lar" on public.items for all to authenticated
  using (household_id = public.my_household())
  with check (household_id = public.my_household());

create policy "minhas inscrições push" on public.push_subscriptions for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- Criar lar (primeira pessoa) e entrar com código (segunda pessoa)
create or replace function public.create_household(p_name text)
returns public.households
language plpgsql
security definer
set search_path = ''
as $$
declare
  h public.households;
  code text;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  if exists (select 1 from public.members where user_id = auth.uid()) then
    raise exception 'already_member';
  end if;
  loop
    -- sem 0/O/1/I para não confundir ao digitar
    code := (select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + floor(random() * 32)::int, 1), '')
             from generate_series(1, 6));
    exit when not exists (select 1 from public.households where invite_code = code);
  end loop;
  insert into public.households (invite_code) values (code) returning * into h;
  insert into public.members (user_id, household_id, slot, display_name) values (auth.uid(), h.id, 1, trim(p_name));
  return h;
end;
$$;

create or replace function public.join_household(p_code text, p_name text)
returns public.households
language plpgsql
security definer
set search_path = ''
as $$
declare
  h public.households;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  if exists (select 1 from public.members where user_id = auth.uid()) then
    raise exception 'already_member';
  end if;
  select * into h from public.households where invite_code = upper(trim(p_code)) for update;
  if not found then raise exception 'invalid_code'; end if;
  if (select count(*) from public.members where household_id = h.id) >= 2 then
    raise exception 'household_full';
  end if;
  insert into public.members (user_id, household_id, slot, display_name) values (auth.uid(), h.id, 2, trim(p_name));
  return h;
end;
$$;

revoke execute on function public.create_household(text) from anon, public;
revoke execute on function public.join_household(text, text) from anon, public;
grant execute on function public.create_household(text) to authenticated;
grant execute on function public.join_household(text, text) to authenticated;

-- Tempo real
alter publication supabase_realtime add table public.events, public.items, public.members;

-- Lembretes: a cada minuto chama a Edge Function send-reminders.
-- URL do projeto e segredo ficam no Vault (nomes: project_url, cron_secret), nunca no repositório.
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

select cron.schedule(
  'nos-lembretes',
  '* * * * *',
  $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url') || '/functions/v1/send-reminders',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')
    ),
    body := '{}'::jsonb
  )
  where exists (select 1 from vault.decrypted_secrets where name = 'cron_secret');
  $$
);
