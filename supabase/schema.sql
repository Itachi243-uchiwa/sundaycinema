-- ============================================================
-- Schéma Supabase pour le plan de salle 3D
-- À exécuter dans : Supabase Dashboard > SQL Editor > New query
-- ============================================================

-- Invités importés depuis le CSV billetterie, ou ajoutés sur place (walk-in)
create table if not exists guests (
  id text primary key,
  name text not null,
  ticket_type text not null default 'Standard',
  seats_count int not null default 1 check (seats_count > 0),
  reference text,
  checked_in boolean not null default false,
  is_walk_in boolean not null default false,
  raw jsonb,
  created_at timestamptz not null default now()
);

-- Sièges : générés côté client par lib/roomLayout.ts, mais l'assignation
-- (guest_id) vit ici pour être partagée entre tous les appareils.
create table if not exists seats (
  id text primary key,        -- ex: "GL-12", "R-3", "S-1"
  guest_id text references guests(id) on delete set null,
  updated_at timestamptz not null default now()
);

-- Station régie (Danny) — une seule ligne
create table if not exists regie_station (
  id text primary key default 'regie-danny',
  guest_id text references guests(id) on delete set null,
  updated_at timestamptz not null default now()
);
insert into regie_station (id) values ('regie-danny') on conflict (id) do nothing;

-- ============================================================
-- Row Level Security : accès ouvert en lecture/écriture pour la clé
-- anon, puisque c'est un outil interne utilisé sur tablette sans
-- compte utilisateur. Si vous voulez restreindre plus tard (ex: code
-- d'accès par PIN), modifiez ces policies.
-- ============================================================

alter table guests enable row level security;
alter table seats enable row level security;
alter table regie_station enable row level security;

create policy "anon can read guests" on guests for select using (true);
create policy "anon can write guests" on guests for insert with check (true);
create policy "anon can update guests" on guests for update using (true);
create policy "anon can delete guests" on guests for delete using (true);

create policy "anon can read seats" on seats for select using (true);
create policy "anon can update seats" on seats for update using (true);
create policy "anon can insert seats" on seats for insert with check (true);

create policy "anon can read regie" on regie_station for select using (true);
create policy "anon can update regie" on regie_station for update using (true);

-- ============================================================
-- Realtime : activer la diffusion des changements pour ces 3 tables
-- (équivalent de cocher "Realtime" sur chaque table dans le Dashboard)
-- ============================================================

alter publication supabase_realtime add table guests;
alter publication supabase_realtime add table seats;
alter publication supabase_realtime add table regie_station;
