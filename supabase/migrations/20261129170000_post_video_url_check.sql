-- Appliquée directement sur la base le 2026-11-29 (test d'intrusion) :
-- le lien « Vidéo » d'un look ne peut être qu'un lien TikTok ou Instagram (anti-phishing via l'API).
alter table public.posts add constraint posts_video_url_valid check (tiktok_url is null or tiktok_url = '' or tiktok_url ~* '^https://([a-z0-9-]+\.)?(tiktok|instagram)\.com/');
