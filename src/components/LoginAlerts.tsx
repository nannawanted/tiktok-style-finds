import { Link } from "@tanstack/react-router";
import { ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { useTranslation } from "@/lib/i18n";
import { useAckLoginAlert, useLoginAlerts, type LoginAlert } from "@/lib/social";

function place(a: LoginAlert, lang: string, fallback: string): string {
  let country = a.country ?? "";
  try {
    if (a.country) country = new Intl.DisplayNames([lang], { type: "region" }).of(a.country) ?? a.country;
  } catch {
    /* code pays brut */
  }
  return [a.city, country].filter(Boolean).join(", ") || fallback;
}

/** Alerte « nouvelle connexion » en haut des notifications (comme Instagram ou Google). */
export function LoginAlerts() {
  const { t, lang } = useTranslation();
  const { data: alerts } = useLoginAlerts();
  const ack = useAckLoginAlert();
  if (!alerts?.length) return null;
  return (
    <ul className="mb-5 space-y-2">
      {alerts.map((a) => (
        <li key={a.id} className="flex gap-3 rounded-3xl bg-primary/10 p-4">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className="font-bold">{t("security.newLoginTitle")}</p>
            <p className="mt-0.5 text-sm text-foreground/70">
              {a.label} · {place(a, lang, t("security.unknownPlace"))}
              <br />
              {new Date(a.first_seen_at).toLocaleString(lang === "fr" ? "fr-BE" : "en-GB", { dateStyle: "medium", timeStyle: "short" })}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={ack.isPending}
                onClick={() => ack.mutate(a.id, { onError: () => toast.error(t("card.actionError")) })}
                className="inline-flex h-11 items-center rounded-full border-[1.5px] border-border px-4 text-sm font-semibold"
              >
                {t("security.itWasMe")}
              </button>
              <Link
                to="/dashboard/settings"
                hash="securite"
                className="inline-flex h-11 items-center rounded-full bg-primary px-4 text-sm font-bold text-primary-foreground"
              >
                {t("security.notMe")}
              </Link>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
