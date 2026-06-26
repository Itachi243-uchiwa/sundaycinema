-- ============================================================
-- Migration v2 — à exécuter UNE FOIS si vous avez déjà exécuté
-- l'ancien schema.sql (celui avec la colonne "role" sur guests).
-- Dans Supabase Dashboard > SQL Editor > New query, collez et exécutez.
-- ============================================================

alter table guests drop constraint if exists guests_role_check;
alter table guests drop column if exists role;

alter table guests add column if not exists ticket_type text not null default 'Standard';
alter table guests add column if not exists seats_count int not null default 1;
alter table guests add column if not exists reference text;
alter table guests add column if not exists checked_in boolean not null default false;
alter table guests add column if not exists is_walk_in boolean not null default false;

alter table guests add constraint guests_seats_count_check check (seats_count > 0);

-- Au cas où Realtime n'était pas encore activé sur ces tables :
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'guests'
  ) then
    alter publication supabase_realtime add table guests;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'seats'
  ) then
    alter publication supabase_realtime add table seats;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'regie_station'
  ) then
    alter publication supabase_realtime add table regie_station;
  end if;
end $$;
