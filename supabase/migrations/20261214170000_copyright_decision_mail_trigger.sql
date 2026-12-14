-- E-mail de décision des signalements officiels envoyé par la base, que la décision soit prise
-- sur le site ou dans Retool (déjà appliqué le 14/12/2026). Même principe que les « Database Webhooks » Supabase.
create extension if not exists pg_net with schema extensions;

create or replace function public.copyright_decision_mail()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform net.http_post(
    url := 'https://lwgccuruqttsjjhyiikm.supabase.co/functions/v1/copyright-mail',
    body := jsonb_build_object('kind', 'decision', 'id', new.id),
    headers := '{"Content-Type":"application/json"}'::jsonb
  );
  return new;
end $$;
revoke all on function public.copyright_decision_mail() from public, anon, authenticated;

drop trigger if exists copyright_reports_decision_mail on public.copyright_reports;
create trigger copyright_reports_decision_mail
after update of status on public.copyright_reports
for each row when (old.status = 'open' and new.status is distinct from 'open' and new.decision_sent_at is null)
execute function public.copyright_decision_mail();
