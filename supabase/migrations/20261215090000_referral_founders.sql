-- Parrainage + badge « Créateur fondateur » (100 places, à vie)
-- Règle : 3 créateurs inscrits avec ton lien qui ont chacun publié 3 looks visibles
-- → tu deviens fondateur, tant qu'il reste des places (100 au total). Aucun argent.

alter table public.creators
  add column if not exists referred_by uuid references public.creators(id) on delete set null,
  add column if not exists founder_at timestamptz,
  add column if not exists founder_rank integer unique;

create index if not exists creators_referred_by_idx on public.creators(referred_by);
create index if not exists creators_founder_idx on public.creators(founder_rank) where founder_rank is not null;

-- Personne ne peut se l'attribuer : les membres n'ont le droit de modifier que certaines colonnes
-- (bio, photos…), et ces trois-là n'en font pas partie. Seul le serveur les remplit.
alter table public.creators add constraint creators_not_self_referred check (referred_by is null or referred_by <> id);
alter table public.creators add constraint creators_founder_rank_range check (founder_rank is null or founder_rank between 1 and 100);

-- La vue publique montre le numéro de fondateur (pour le badge)
create or replace view public.creators_public as
  select id, username, bio, profile_image, banner_image, created_at, styles, tiktok_url, instagram_url, founder_rank
  from public.creators
  where blocked_at is null;

-- Nouveaux types de notifications
alter table public.notifications drop constraint notifications_type_check;
alter table public.notifications add constraint notifications_type_check
  check (type = any (array['new_post','new_follower','likes_milestone','referral_validated','founder']));

-- Nombre de looks visibles d'un créateur
create or replace function public.visible_looks(p_creator uuid)
returns integer language sql stable security definer set search_path = public as $$
  select count(*)::int from public.posts where creator_id = p_creator and hidden_at is null;
$$;
revoke all on function public.visible_looks(uuid) from public, anon, authenticated;

-- Vérifie si un parrain a atteint 3 filleuls validés, et lui donne le badge s'il reste des places
create or replace function public.check_founder(p_referrer uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_validated int;
  v_count int;
begin
  if p_referrer is null then return; end if;
  if exists (select 1 from public.creators where id = p_referrer and (founder_at is not null or blocked_at is not null)) then
    return;
  end if;

  select count(*) into v_validated
  from public.creators c
  where c.referred_by = p_referrer and c.blocked_at is null and public.visible_looks(c.id) >= 3;
  if v_validated < 3 then return; end if;

  -- Un seul à la fois : jamais plus de 100 fondateurs, même si deux arrivent en même temps
  perform pg_advisory_xact_lock(hashtext('hurry_founders'));
  select count(*) into v_count from public.creators where founder_rank is not null;
  if v_count >= 100 then return; end if;

  update public.creators
     set founder_at = now(), founder_rank = v_count + 1
   where id = p_referrer and founder_at is null;
  if found then
    insert into public.notifications (user_id, type) values (p_referrer, 'founder');
  end if;
end;
$$;
revoke all on function public.check_founder(uuid) from public, anon, authenticated;

-- À chaque look publié / masqué / réaffiché : le filleul devient-il validé ? son parrain fondateur ?
create or replace function public.trg_referral_progress()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_creator uuid := new.creator_id;
  v_referrer uuid;
  v_looks int;
begin
  select referred_by into v_referrer from public.creators where id = v_creator;
  if v_referrer is null then return null; end if;

  v_looks := public.visible_looks(v_creator);
  -- Le filleul vient d'atteindre 3 looks : on prévient le parrain (une seule fois)
  if v_looks >= 3 and not exists (
    select 1 from public.notifications where user_id = v_referrer and type = 'referral_validated' and actor_id = v_creator
  ) then
    insert into public.notifications (user_id, type, actor_id) values (v_referrer, 'referral_validated', v_creator);
  end if;

  perform public.check_founder(v_referrer);
  return null;
end;
$$;
revoke all on function public.trg_referral_progress() from public, anon, authenticated;

drop trigger if exists posts_referral_progress on public.posts;
create trigger posts_referral_progress
  after insert or update of hidden_at on public.posts
  for each row execute function public.trg_referral_progress();

-- Tableau de bord du parrainage (seulement pour soi)
create or replace function public.my_referrals()
returns json language sql stable security definer set search_path = public as $$
  select json_build_object(
    'invited', (select count(*) from public.creators where referred_by = auth.uid()),
    'validated', (select count(*) from public.creators c where c.referred_by = auth.uid() and c.blocked_at is null and public.visible_looks(c.id) >= 3),
    'founder_rank', (select founder_rank from public.creators where id = auth.uid()),
    'places_left', greatest(0, 100 - (select count(*) from public.creators where founder_rank is not null)),
    'filleuls', coalesce((
      select json_agg(json_build_object('username', c.username, 'looks', public.visible_looks(c.id), 'joined', c.created_at) order by c.created_at desc)
      from public.creators c where c.referred_by = auth.uid() and c.blocked_at is null
    ), '[]'::json)
  )
  where auth.uid() is not null;
$$;
revoke all on function public.my_referrals() from public, anon;
grant execute on function public.my_referrals() to authenticated;

-- Places restantes (affiché publiquement, sur la page des règles)
create or replace function public.founder_places_left()
returns integer language sql stable security definer set search_path = public as $$
  select greatest(0, 100 - count(*))::int from public.creators where founder_rank is not null;
$$;
revoke all on function public.founder_places_left() from public;
grant execute on function public.founder_places_left() to anon, authenticated;
