-- 10 looks épinglés maximum en même temps (avant : 3). Déjà appliqué sur la base le 14/12/2026.
CREATE OR REPLACE FUNCTION public.set_post_pinned(p_post uuid, p_pinned boolean)
 RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare v_owner uuid; v_count int;
begin
  select creator_id into v_owner from posts where id = p_post;
  if v_owner is null or v_owner <> auth.uid() then raise exception 'not_owner'; end if;
  if p_pinned then
    select count(*) into v_count from posts where creator_id = v_owner and pinned_at is not null and id <> p_post;
    if v_count >= 10 then return 'max_pins'; end if;
    update posts set pinned_at = now() where id = p_post;
  else
    update posts set pinned_at = null where id = p_post;
  end if;
  return 'ok';
end $function$;
