-- Alerte « nouvelle connexion » : un appareil = une ligne par compte.
-- On ne garde qu'une empreinte de l'identifiant de l'appareil (jamais l'adresse IP), un nom lisible
-- (« Safari · iPhone ») et la ville / le pays approximatifs. Écriture uniquement côté serveur (clé service).
create table if not exists public.login_devices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  device_hash text not null,
  label text not null,
  city text,
  country text,
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  alerted boolean not null default false,
  acknowledged_at timestamptz,
  unique (user_id, device_hash)
);

create index if not exists login_devices_user_alerts_idx
  on public.login_devices (user_id, first_seen_at desc) where alerted and acknowledged_at is null;

alter table public.login_devices enable row level security;

drop policy if exists "Voir ses appareils" on public.login_devices;
create policy "Voir ses appareils" on public.login_devices
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "Confirmer une alerte" on public.login_devices;
create policy "Confirmer une alerte" on public.login_devices
  for update to authenticated using (auth.uid() = user_id and alerted) with check (auth.uid() = user_id);

-- Droits minimaux : lecture de ses lignes, et une seule colonne modifiable (acknowledged_at).
revoke all on table public.login_devices from anon, authenticated;
grant select on table public.login_devices to authenticated;
grant update (acknowledged_at) on table public.login_devices to authenticated;
