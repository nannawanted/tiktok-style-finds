import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { LOOKS_TO_VALIDATE, REFERRALS_FOR_FOUNDER, useMyReferrals } from "@/lib/referral";
import { Check, Copy, Crown, Share2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { useTranslation } from "@/lib/i18n";
import { BRAND_NAME } from "@/lib/site";
import { inviteLink } from "@/lib/invite";
import { StatsHeader } from "@/components/stats/StatsUI";
import { Skeleton } from "@/components/ui/skeleton";
import { FounderBadge } from "@/components/referral/FounderBadge";

export const Route = createFileRoute("/_authenticated/dashboard/parrainage")({
  head: () => ({ meta: [{ title: `Parrainage — ${BRAND_NAME}` }, { name: "robots", content: "noindex" }] }),
  component: ReferralPage,
});

/** Parrainage façon Vinted / Airbnb : un lien perso, un compteur, et les règles écrites en clair. */
function ReferralPage() {
  const { t } = useTranslation();
  const { data, isLoading } = useMyReferrals();
  const { user } = useAuth();
  const { data: me } = useQuery({
    queryKey: ["me-username", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase.from("creators").select("username").eq("id", user!.id).maybeSingle();
      return data?.username ?? null;
    },
  });
  const link = me ? inviteLink(me) : "";

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      toast.success(t("referral.copied"));
    } catch {
      toast(link);
    }
  }
  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({ title: BRAND_NAME, text: t("referral.shareText"), url: link });
        return;
      } catch {
        /* partage annulé */
      }
    }
    copy();
  }

  const validated = Math.min(data?.validated ?? 0, REFERRALS_FOR_FOUNDER);

  return (
    <main className="mx-auto max-w-2xl px-4 pb-24 pt-6 md:px-6">
      <StatsHeader title={t("referral.title")} />

      {/* Statut */}
      {isLoading ? (
        <Skeleton className="mt-6 h-40 rounded-3xl" />
      ) : data?.founder_rank ? (
        <section className="mt-6 rounded-3xl bg-ink p-6 text-surface">
          <FounderBadge rank={data.founder_rank} />
          <h2 className="font-display mt-3 text-2xl font-bold">{t("referral.youAreFounder")}</h2>
          <p className="mt-2 text-sm leading-relaxed text-surface/80">{t("referral.youAreFounderText")}</p>
        </section>
      ) : (
        <section className="mt-6 rounded-3xl bg-surface p-6">
          <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-foreground/55">
            <Crown className="h-4 w-4 text-[#C9A227]" aria-hidden="true" />
            {t("referral.placesLeft").replace("{n}", String(data?.places_left ?? 100))}
          </p>
          <h2 className="font-display mt-2 text-2xl font-bold leading-tight">{t("referral.goalTitle")}</h2>
          <p className="mt-2 text-sm leading-relaxed text-foreground/70">{t("referral.goalText")}</p>
          {/* Progression : 3 cases */}
          <div className="mt-5 flex gap-2" aria-label={t("referral.progress").replace("{n}", String(validated))}>
            {Array.from({ length: REFERRALS_FOR_FOUNDER }).map((_, i) => (
              <span key={i} className={`flex h-12 flex-1 items-center justify-center rounded-2xl ${i < validated ? "bg-ink text-surface" : "bg-card text-foreground/40"}`}>
                {i < validated ? <Check className="h-5 w-5" aria-hidden="true" /> : <span className="text-sm font-bold">{i + 1}</span>}
              </span>
            ))}
          </div>
          <p className="mt-2 text-sm font-semibold">{t("referral.progress").replace("{n}", String(validated))}</p>
          {data && data.places_left === 0 && <p className="mt-3 rounded-2xl bg-card p-3 text-sm">{t("referral.full")}</p>}
        </section>
      )}

      {/* Lien perso */}
      <section className="mt-5 rounded-3xl bg-surface p-5">
        <h2 className="text-base font-bold">{t("referral.yourLink")}</h2>
        <div className="mt-3 flex items-center gap-2 rounded-2xl bg-card p-2 pl-4">
          <span className="min-w-0 flex-1 truncate text-sm text-foreground/75">{link || "…"}</span>
          <button type="button" onClick={copy} disabled={!link} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-ink px-4 text-sm font-bold text-surface">
            <Copy className="h-4 w-4" aria-hidden="true" />
            {t("referral.copy")}
          </button>
        </div>
        <button type="button" onClick={share} disabled={!link} className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary font-bold text-primary-foreground">
          <Share2 className="h-4 w-4" aria-hidden="true" />
          {t("referral.share")}
        </button>
      </section>

      {/* Filleuls */}
      <section className="mt-5 rounded-3xl bg-surface p-5">
        <h2 className="text-base font-bold">
          {t("referral.yourInvites")} <span className="font-normal text-foreground/55">({data?.invited ?? 0})</span>
        </h2>
        {!data?.filleuls.length ? (
          <p className="mt-2 text-sm text-foreground/65">{t("referral.noInvites")}</p>
        ) : (
          <ul className="mt-3 divide-y divide-border/60">
            {data.filleuls.map((f) => {
              const ok = f.looks >= LOOKS_TO_VALIDATE;
              return (
                <li key={f.username} className="flex items-center gap-3 py-3">
                  <Link to="/@{$username}" params={{ username: f.username }} className="min-w-0 flex-1 truncate font-semibold hover:underline">
                    @{f.username}
                  </Link>
                  <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${ok ? "bg-ink text-surface" : "bg-card text-foreground/70"}`}>
                    {ok ? t("referral.validated") : t("referral.looksProgress").replace("{n}", String(Math.min(f.looks, LOOKS_TO_VALIDATE)))}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Règles, en clair */}
      <section className="mt-5 rounded-3xl bg-surface p-5">
        <h2 className="text-base font-bold">{t("referral.rulesTitle")}</h2>
        <ul className="mt-3 space-y-2 text-sm leading-relaxed text-foreground/80">
          <li>• {t("referral.rule1")}</li>
          <li>• {t("referral.rule2")}</li>
          <li>• {t("referral.rule3")}</li>
          <li>• {t("referral.rule4")}</li>
        </ul>
        <Link to="/parrainage" className="mt-3 inline-block text-sm font-semibold text-primary underline underline-offset-4">
          {t("referral.fullRules")} →
        </Link>
      </section>
    </main>
  );
}
