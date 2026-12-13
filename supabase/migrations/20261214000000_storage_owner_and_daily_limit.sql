-- Photos envoyées par les membres (déjà appliqué sur la base le 14/12/2026).
-- Comme les grandes plateformes : chaque fichier porte l'identifiant de son auteur,
-- et chaque membre peut envoyer au plus 150 images par 24 h (anti-remplissage du stockage).
create or replace function public.storage_uploads_last_day(p_uid uuid)
returns integer language sql stable security definer set search_path = '' as $$
  select count(*)::int from storage.objects o
  where o.owner_id = p_uid::text and o.created_at > now() - interval '24 hours';
$$;
revoke all on function public.storage_uploads_last_day(uuid) from public, anon;
grant execute on function public.storage_uploads_last_day(uuid) to authenticated;

drop policy if exists "Authenticated users can upload covers" on storage.objects;
create policy "Membres envoient leurs photos de looks" on storage.objects for insert to authenticated
with check (
  bucket_id = 'covers'
  and (left(name, 37) = (select auth.uid())::text || '_' or left(name, 44) = 'thumbs/' || (select auth.uid())::text || '_')
  and public.storage_uploads_last_day((select auth.uid())) < 150
);

drop policy if exists "Upload avatar" on storage.objects;
create policy "Upload avatar" on storage.objects for insert to authenticated
with check (bucket_id = 'avatars' and name like (select auth.uid())::text || '.%' and public.storage_uploads_last_day((select auth.uid())) < 150);
drop policy if exists "Upload banner" on storage.objects;
create policy "Upload banner" on storage.objects for insert to authenticated
with check (bucket_id = 'banners' and name like (select auth.uid())::text || '.%' and public.storage_uploads_last_day((select auth.uid())) < 150);
