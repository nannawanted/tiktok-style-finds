-- Résultat de l'envoi de l'e-mail d'alerte (pour comprendre pourquoi un e-mail n'est pas parti) :
-- 'sent', 'not_configured', 'failed_auth', 'failed_network' ou 'failed_other'. Jamais de détail technique ni de secret.
alter table public.login_devices add column if not exists alert_email text;
