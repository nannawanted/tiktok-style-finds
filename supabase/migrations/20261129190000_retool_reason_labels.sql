-- Appliquée directement sur la base le 2026-11-29 : raisons de signalement en français dans Retool.
create or replace function moderation.reason_label(p_reason text)
returns text language sql immutable set search_path to 'public' as $$
  select case p_reason
    when 'broken_link' then 'Lien faux ou cassé' when 'scam' then 'Arnaque / faux site'
    when 'shocking' then 'Contenu choquant' when 'stolen_photo' then 'Vol de photo'
    when 'underage' then 'Moins de 18 ans' when 'off_topic' then 'Hors sujet'
    when 'my_image' then 'C''est moi, sans mon accord' when 'counterfeit' then 'Contrefaçon'
    when 'impersonation' then 'Usurpation d''identité' when 'harassment' then 'Harcèlement / haine'
    else p_reason end
$$;
revoke all on function moderation.reason_label(text) from public, anon, authenticated;
grant execute on function moderation.reason_label(text) to retool_moderator;
-- moderation.reported_looks : string_agg(moderation.reason_label(r.reason) || ' ×' || r.n, ', ')
