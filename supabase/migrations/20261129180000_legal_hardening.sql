-- Appliquée directement sur la base le 2026-11-29 (revue juridique).
-- 1) Comptes existants : date de naissance + acceptation des conditions à la prochaine connexion.
--    Moins de 18 ans : compte suspendu avec la raison « age ».
create or replace function public.complete_account_check(p_birth_date date, p_terms_version text)
returns text language plpgsql security definer set search_path to 'public' as $function$
declare v_uid uuid := auth.uid(); v_bd date;
begin
  if v_uid is null then raise exception 'not_logged_in'; end if;
  if p_terms_version !~ '^\d{4}-\d{2}-\d{2}$' then raise exception 'bad_version'; end if;
  select coalesce(birth_date, p_birth_date) into v_bd from creators where id = v_uid;
  if v_bd is null or v_bd < date '1900-01-01' or v_bd > current_date then raise exception 'bad_birth_date'; end if;
  if v_bd > (current_date - interval '18 years')::date then
    update creators set birth_date = v_bd, age_checked_at = now(), blocked_at = coalesce(blocked_at, now()) where id = v_uid;
    insert into moderation_notices (user_id, kind, data) values (v_uid, 'account_blocked', jsonb_build_object('reason', 'age'));
    return 'underage';
  end if;
  update creators set birth_date = v_bd, age_checked_at = now(), terms_version = p_terms_version, terms_accepted_at = now() where id = v_uid;
  return 'ok';
end $function$;
revoke all on function public.complete_account_check(date, text) from public, anon;
grant execute on function public.complete_account_check(date, text) to authenticated;

-- 2) Nouvelles raisons de signalement : droit à l'image, contrefaçon, usurpation, harcèlement / haine.
alter table public.reports
  drop constraint reports_reason_check,
  add constraint reports_reason_check check (reason = any (array['broken_link','scam','shocking','stolen_photo','underage','off_topic','my_image','counterfeit','impersonation','harassment']));
