-- HIVE Supabase schema (run once after the Supabase project exists).
-- Mirrors STONE's player-state pattern: one row per Telegram user, JSONB
-- state, optimistic-concurrency version.

create table if not exists public.hive_players (
  id bigint primary key,
  state jsonb not null default '{}'::jsonb,
  version int not null default 0,
  updated_at timestamptz not null default now()
);

-- Optimistic-concurrency save: updates only when the version matches.
create or replace function public.hive_save_state(p_id bigint, p_version int, p_state jsonb)
returns boolean
language plpgsql
security definer
as $$
declare
  updated int;
begin
  update public.hive_players
    set state = p_state, version = version + 1, updated_at = now()
    where id = p_id and version = p_version;
  get diagnostics updated = row_count;
  if updated = 0 then
    insert into public.hive_players (id, state, version)
    values (p_id, p_state, 1)
    on conflict (id) do nothing;
    get diagnostics updated = row_count;
    return updated > 0;
  end if;
  return true;
end;
$$;

-- Lock the table down: only the service role (Edge Functions) reads/writes.
alter table public.hive_players enable row level security;
-- No permissive policies: anon/authenticated get nothing by default.
