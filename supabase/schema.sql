-- Sincronización de musician-app en Supabase.
-- Crea UNA tabla nueva y aislada. No toca ninguna otra tabla del proyecto.
-- Correr una sola vez en: Supabase → SQL Editor → pegar → Run.

create table if not exists public.musician_app_state (
  owner      uuid        not null default auth.uid() references auth.users(id) on delete cascade,
  key        text        not null,
  data       jsonb       not null,
  updated_at timestamptz not null default now(),
  primary key (owner, key)
);

alter table public.musician_app_state enable row level security;

-- Cada usuario solo ve y escribe sus propias filas.
drop policy if exists "musician_app_state owner" on public.musician_app_state;
create policy "musician_app_state owner"
  on public.musician_app_state
  for all
  to authenticated
  using (owner = auth.uid())
  with check (owner = auth.uid());
