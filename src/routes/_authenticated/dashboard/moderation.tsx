import { createFileRoute, Link } from "@tanstack/react-router";
import { BackButton } from "@/components/BackButton";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Ban, Check, ExternalLink, ShieldAlert, Trash2, FileText } from "lucide-react";
import { toast } from "sonner";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useTranslation, type TKey } from "@/lib/i18n";
import { REPORT_ALERT_THRESHOLD, useCopyrightQueue, useImageQuota, type CopyrightItem, useIsAdmin, useModerationQueue, useUnverifiedPosts, type ModerationItem } from "@/lib/social";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

import { BRAND_NAME } from "@/lib/site";
export const Route = createFileRoute("/_authenticated/dashboard/moderation")({
  head: () => ({ meta: [{ title: `Modération — ${BRAND_NAME}` }, { name: "robots", content: "noindex" }] }),
  component: Moderation,
});

const REASON_LABEL: Record<string, TKey> = {
  broken_link: "report.brokenLink",
  scam: "report.scam",
  shocking: "report.shocking",
  stolen_photo: "report.stolen",
  underage: "report.underage",
  off_topic: "report.offTopic",
  my_image: "report.myImage",
  counterfeit: "report.counterfeit",
  impersonation: "report.impersonation",
  harassment: "report.harassment",
};

function ReasonCounts({ postId }: { postId: string }) {
  const { t } = useTranslation();
  const { data } = useQuery({
    queryKey: ["moderation-reasons", postId],
    queryFn: async () => {
      const { data: rows } = await supabase.rpc("moderation_reason_counts" as never, { p_post: postId } as never);
      return (rows ?? []) as { reason: string; n: number }[];
    },
  });
  return (
    <div className="mt-2 flex flex-wrap gap-1.5">
      {(data ?? []).map((r) => (
        <span key={r.reason} className="rounded-full bg-background px-2.5 py-1 text-[12px] font-semibold">
          {REASON_LABEL[r.reason] ? t(REASON_LABEL[r.reason]) : r.reason} · {Number(r.n)}
        </span>
      ))}
    </div>
  );
}

/** Admin : tenues signalées. À 3 signalements, une alerte arrive ; l'admin garde ou supprime. */
function Moderation() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const { data: isAdmin } = useIsAdmin();
  const { data, isLoading } = useModerationQueue(1);
  const [toRemove, setToRemove] = useState<ModerationItem | null>(null);
  const [toBlock, setToBlock] = useState<ModerationItem | null>(null);
  const { data: blocked } = useQuery({
    queryKey: ["blocked-users"],
    enabled: !!isAdmin,
    queryFn: async () => {
      const { data: rows } = await supabase.rpc("blocked_users" as never);
      return (rows ?? []) as { id: string; username: string; profile_image: string | null; blocked_at: string }[];
    },
  });

  async function setBlocked(userId: string, block: boolean) {
    const { error } = await supabase.rpc("moderate_user" as never, { p_user: userId, p_block: block } as never);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(block ? t("moderation.blocked") : t("moderation.unblocked"));
    qc.invalidateQueries({ queryKey: ["blocked-users"] });
    qc.invalidateQueries({ queryKey: ["moderation-queue"] });
    qc.invalidateQueries({ queryKey: ["feed"] });
  }

  async function act(postId: string, action: "keep" | "remove") {
    const { error } = await supabase.rpc("moderate_post" as never, { p_post: postId, p_action: action } as never);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(action === "keep" ? t("moderation.kept") : t("moderation.removed"));
    qc.invalidateQueries({ queryKey: ["moderation-queue"] });
    qc.invalidateQueries({ queryKey: ["feed"] });
  }

  if (isAdmin === false) {
    return <main className="mx-auto max-w-2xl px-4 py-10 text-center text-foreground/70">{t("brandStats.adminOnly")}</main>;
  }

  const items = data ?? [];
  return (
    <main className="mx-auto max-w-3xl px-4 pb-8 pt-4 md:pt-8">
      <div className="flex items-center gap-3">
        <BackButton fallback="/dashboard" />
        <h1 className="font-display text-3xl font-bold">{t("moderation.title")}</h1>
        <Link to="/dashboard/dossier" className="ml-auto flex h-11 items-center gap-1.5 rounded-full bg-surface px-4 text-sm font-semibold">
          <FileText className="h-4 w-4" aria-hidden="true" /> {t("dossier.navLink")}
        </Link>
      </div>

      <CopyrightQueue />

      {isLoading ? (
        <p className="mt-6 text-sm text-foreground/60">…</p>
      ) : items.length === 0 ? (
        <p className="mt-6 rounded-3xl border-[1.5px] border-dashed border-border p-8 text-center text-sm text-foreground/65">{t("moderation.empty")}</p>
      ) : (
        <ul className="mt-5 space-y-3">
          {items.map((it) => {
            const alert = it.open_reports >= REPORT_ALERT_THRESHOLD;
            return (
              <li key={it.post_id} className={`rounded-3xl p-4 ${alert ? "bg-primary/10 ring-2 ring-primary/40" : "bg-surface"}`}>
                <div className="flex gap-3">
                  <Link to="/post/$id" params={{ id: it.post_id }} className="h-24 w-[72px] shrink-0 overflow-hidden rounded-2xl bg-card">
                    {it.cover_image && <img src={it.cover_image} alt="" className="h-full w-full object-cover" />}
                  </Link>
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1.5 text-[13px] font-bold text-primary">
                      {alert && <ShieldAlert className="h-4 w-4" aria-hidden="true" />}
                      {it.open_reports} {it.open_reports > 1 ? t("moderation.reports") : t("moderation.report")}
                    </p>
                    <p className="truncate text-[15px] font-bold">{it.title}</p>
                    <p className="truncate text-[13px] text-foreground/60">
                      @{it.creator_username}
                      {it.creator_reported_posts > 1 && (
                        <span className="ml-1.5 font-semibold text-primary">· {it.creator_reported_posts} {t("moderation.repeat")}</span>
                      )}
                    </p>
                    <ReasonCounts postId={it.post_id} />
                  </div>
                </div>
                {it.details.length > 0 && (
                  <ul className="mt-3 space-y-1.5">
                    {it.details.slice(0, 5).map((d, i) => (
                      <li key={i} className="rounded-2xl bg-background px-3 py-2 text-[13px] leading-snug text-foreground/80">« {d} »</li>
                    ))}
                  </ul>
                )}
                <div className="mt-3 grid grid-cols-[1fr_1fr_auto] gap-2">
                  <button type="button" onClick={() => act(it.post_id, "keep")} className="flex h-11 items-center justify-center gap-1.5 rounded-full border-[1.5px] border-border bg-surface text-sm font-semibold">
                    <Check className="h-4 w-4" aria-hidden="true" /> {t("moderation.keep")}
                  </button>
                  <button type="button" onClick={() => setToRemove(it)} className="flex h-11 items-center justify-center gap-1.5 rounded-full bg-destructive text-sm font-semibold text-destructive-foreground">
                    <Trash2 className="h-4 w-4" aria-hidden="true" /> {t("moderation.remove")}
                  </button>
                  <Link to="/post/$id" params={{ id: it.post_id }} aria-label={t("dashboard.preview")} className="flex h-11 w-11 items-center justify-center rounded-full bg-surface">
                    <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
                <button type="button" onClick={() => setToBlock(it)} className="mt-2 inline-flex items-center gap-1.5 px-1 text-[13px] font-semibold text-destructive underline underline-offset-4">
                  <Ban className="h-3.5 w-3.5" aria-hidden="true" /> {t("moderation.blockUser")} @{it.creator_username}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {/* Comptes bloqués */}
      <section className="mt-10">
        <h2 className="font-display text-2xl font-bold">{t("moderation.blockedTitle")}</h2>
        {!blocked || blocked.length === 0 ? (
          <p className="mt-3 text-sm text-foreground/55">{t("moderation.noBlocked")}</p>
        ) : (
          <ul className="mt-3 divide-y divide-border/60 rounded-3xl bg-surface px-4">
            {blocked.map((b) => (
              <li key={b.id} className="flex items-center gap-3 py-3">
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">@{b.username}</span>
                  <span className="block text-xs text-foreground/55">{new Date(b.blocked_at).toLocaleDateString("fr-BE")}</span>
                </span>
                <button type="button" onClick={() => setBlocked(b.id, false)} className="rounded-full border-[1.5px] border-border px-4 py-2 text-sm font-semibold">
                  {t("moderation.unblock")}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <UnverifiedPhotos onRemove={(id) => act(id, "remove")} />

      <UnverifiedProfileImages />

      <BlockedSites />

      <AdminLog />

      <AlertDialog open={!!toBlock} onOpenChange={(o) => !o && setToBlock(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("moderation.blockTitle")} @{toBlock?.creator_username}</AlertDialogTitle>
            <AlertDialogDescription>{t("moderation.blockDesc")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("dashboard.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (toBlock) void setBlocked(toBlock.creator_id, true);
                setToBlock(null);
              }}
            >
              {t("moderation.blockUser")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!toRemove} onOpenChange={(o) => !o && setToRemove(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("moderation.removeTitle")}</AlertDialogTitle>
            <AlertDialogDescription>{t("moderation.removeDesc")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("dashboard.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (toRemove) void act(toRemove.post_id, "remove");
                setToRemove(null);
              }}
            >
              {t("moderation.remove")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  );
}

/**
 * Demandes de retrait pour droits d'auteur (formulaire public /droits-auteur).
 * Décision humaine (art. 16 §6 DSA) ; retrait = avertissement de 90 jours, 3 = compte suspendu (modèle YouTube) ;
 * le créateur reçoit un avis motivé (art. 17 DSA) et la personne qui signale la décision (art. 16 §5).
 */
function CopyrightQueue() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const { data } = useCopyrightQueue();
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [toRemove, setToRemove] = useState<CopyrightItem | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  async function decide(it: CopyrightItem, action: "remove" | "keep") {
    setBusy(it.id);
    const { data: res, error } = await supabase.rpc("resolve_copyright_report" as never, { p_report: it.id, p_action: action, p_note: notes[it.id] ?? null } as never);
    setBusy(null);
    if (error) {
      toast.error(error.message);
      return;
    }
    const r = res as unknown as { blocked?: boolean } | null;
    toast.success(action === "keep" ? t("copyright.kept") : r?.blocked ? t("copyright.removedBlocked") : t("copyright.removed"));
    // L'e-mail de décision part maintenant depuis la base (déclencheur copyright_reports_decision_mail),
    // pour le site comme pour Retool : plus d'envoi ici, sinon il partirait en double.
    qc.invalidateQueries({ queryKey: ["copyright-queue"] });
    qc.invalidateQueries({ queryKey: ["feed"] });
    qc.invalidateQueries({ queryKey: ["admin-log"] });
    qc.invalidateQueries({ queryKey: ["blocked-users"] });
  }

  return (
    <section id="droits-auteur" className="mt-6 scroll-mt-24">
      <h2 className="font-display text-2xl font-bold">{t("copyright.queueTitle")}</h2>
      {!data || data.length === 0 ? (
        <p className="mt-3 text-sm text-foreground/55">{t("copyright.queueEmpty")}</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {data.map((it) => (
            <li key={it.id} className="rounded-3xl bg-primary/10 p-4 ring-2 ring-primary/40">
              <div className="flex gap-3">
                <div className="h-24 w-[72px] shrink-0 overflow-hidden rounded-2xl bg-card">
                  {it.post_cover && <img src={it.post_cover} alt="" className="h-full w-full object-cover" />}
                </div>
                <div className="min-w-0 flex-1 text-[13px] leading-snug">
                  <p className="font-bold text-primary">
                    {it.kind === "illegal" && it.illegal_category === "minors" && (
                      <span className="mr-1.5 rounded-full bg-destructive px-2 py-0.5 text-[11px] uppercase text-destructive-foreground">{t("copyright.priority")}</span>
                    )}
                    {t(it.kind === "trademark" ? "copyright.kTrademark" : it.kind === "illegal" ? "copyright.kIllegal" : "copyright.kCopyright")} · Réf. {it.ref} ·{" "}
                    {new Date(it.created_at).toLocaleDateString("fr-BE")}
                  </p>
                  <p className="truncate text-[15px] font-bold">{it.post_title}</p>
                  <p className="truncate text-foreground/60">
                    @{it.creator_username}
                    {it.creator_strikes > 0 && <span className="ml-1.5 font-semibold text-primary">· {it.creator_strikes} {t("copyright.strikes")}</span>}
                  </p>
                  <p className="mt-1 text-foreground/70">
                    {it.email ? (
                      <>
                        {t("copyright.by")} {it.full_name} ({it.relation === "owner" ? t("copyright.asOwner") : it.relation === "agent" ? t("copyright.asAgent") : t("copyright.asOther")}) · {it.email}
                      </>
                    ) : (
                      t("copyright.anonymous")
                    )}
                  </p>
                </div>
              </div>
              <dl className="mt-3 space-y-2 rounded-2xl bg-background p-3 text-[13px] leading-snug">
                {it.kind === "illegal" && it.illegal_category && (
                  <div>
                    <dt className="font-semibold">{t("copyright.category")}</dt>
                    <dd className="text-foreground/80">{t(`copyright.cat_${it.illegal_category}` as TKey)}</dd>
                  </div>
                )}
                {it.kind === "trademark" && (
                  <div>
                    <dt className="font-semibold">{t("copyright.tmName")}</dt>
                    <dd className="text-foreground/80">
                      {it.tm_name} — {it.tm_country}, n° {it.tm_number}
                      {it.tm_registry_url && (
                        <>
                          {" "}
                          <a href={it.tm_registry_url} target="_blank" rel="noopener noreferrer nofollow" className="break-all text-primary underline">
                            {it.tm_registry_url}
                          </a>
                        </>
                      )}
                    </dd>
                  </div>
                )}
                <div>
                  <dt className="font-semibold">
                    {t(it.kind === "trademark" ? "copyright.tmOwnerName" : it.kind === "illegal" ? "copyright.illegalWhat" : "copyright.work")}
                  </dt>
                  <dd className="text-foreground/80">{it.work_description}</dd>
                </div>
                {it.original_url && (
                  <div>
                    <dt className="font-semibold">{t("copyright.original")}</dt>
                    <dd>
                      <a href={it.original_url} target="_blank" rel="noopener noreferrer nofollow" className="break-all text-primary underline">
                        {it.original_url}
                      </a>
                    </dd>
                  </div>
                )}
                <div>
                  <dt className="font-semibold">{t("copyright.explanation")}</dt>
                  <dd className="text-foreground/80">{it.explanation}</dd>
                </div>
              </dl>
              <label className="mt-3 block text-[13px] font-semibold" htmlFor={`cr-note-${it.id}`}>
                {t("copyright.note")}
              </label>
              <textarea
                id={`cr-note-${it.id}`}
                rows={2}
                maxLength={1000}
                value={notes[it.id] ?? ""}
                onChange={(e) => setNotes((n) => ({ ...n, [it.id]: e.target.value }))}
                className="mt-1 w-full rounded-2xl border-[1.5px] border-border bg-background px-3 py-2 text-[14px] outline-none focus:border-foreground/50"
              />
              <div className="mt-2 grid grid-cols-[1fr_1fr_auto] gap-2">
                <button type="button" disabled={busy === it.id} onClick={() => decide(it, "keep")} className="flex h-11 items-center justify-center gap-1.5 rounded-full border-[1.5px] border-border bg-surface text-sm font-semibold disabled:opacity-50">
                  <Check className="h-4 w-4" aria-hidden="true" /> {t("copyright.keep")}
                </button>
                <button type="button" disabled={busy === it.id} onClick={() => setToRemove(it)} className="flex h-11 items-center justify-center gap-1.5 rounded-full bg-destructive text-sm font-semibold text-destructive-foreground disabled:opacity-50">
                  <Trash2 className="h-4 w-4" aria-hidden="true" /> {t("copyright.remove")}
                </button>
                {it.post_id ? (
                  <Link to="/post/$id" params={{ id: it.post_id }} aria-label={t("dashboard.preview")} className="flex h-11 w-11 items-center justify-center rounded-full bg-surface">
                    <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  </Link>
                ) : (
                  <span />
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      <AlertDialog open={!!toRemove} onOpenChange={(o) => !o && setToRemove(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("copyright.removeTitle")}</AlertDialogTitle>
            <AlertDialogDescription>{t(toRemove?.kind === "illegal" ? "copyright.removeDescIllegal" : "copyright.removeDesc")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("dashboard.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (toRemove) void decide(toRemove, "remove");
                setToRemove(null);
              }}
            >
              {t("copyright.remove")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}

/** Sites interdits : plus aucun lien vers eux ne peut être ajouté, et les liens existants ne redirigent plus. */
function BlockedSites() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [domain, setDomain] = useState("");
  const { data: sites } = useQuery({
    queryKey: ["blocked-domains"],
    queryFn: async () => {
      const { data } = await supabase.from("blocked_domains" as never).select("domain, created_at").order("created_at", { ascending: false });
      return (data ?? []) as unknown as { domain: string; created_at: string }[];
    },
  });

  async function add() {
    const d = domain.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").split(/[/?#:]/)[0];
    if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(d)) {
      toast.error(t("link.bad_host"));
      return;
    }
    const { error } = await supabase.from("blocked_domains" as never).insert({ domain: d } as never);
    if (error && !error.message.includes("duplicate")) {
      toast.error(error.message);
      return;
    }
    setDomain("");
    toast.success(t("moderation.siteBlocked"));
    qc.invalidateQueries({ queryKey: ["blocked-domains"] });
  }

  async function remove(d: string) {
    const { error } = await supabase.from("blocked_domains" as never).delete().eq("domain" as never, d as never);
    if (error) {
      toast.error(error.message);
      return;
    }
    qc.invalidateQueries({ queryKey: ["blocked-domains"] });
  }

  return (
    <section className="mt-10">
      <h2 className="font-display text-2xl font-bold">{t("moderation.sitesTitle")}</h2>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void add();
        }}
        className="mt-3 flex items-center gap-2 rounded-full border-[1.5px] border-border bg-surface py-1.5 pl-4 pr-1.5"
      >
        <input
          value={domain}
          onChange={(e) => setDomain(e.target.value)}
          placeholder="exemple.com"
          aria-label={t("moderation.sitesTitle")}
          autoCapitalize="none"
          className="min-w-0 flex-1 bg-transparent py-2 text-[15px] outline-none"
        />
        <button type="submit" disabled={!domain.trim()} className="rounded-full bg-ink px-4 py-2.5 text-sm font-semibold text-surface disabled:opacity-40">
          {t("moderation.blockSite")}
        </button>
      </form>
      {sites && sites.length > 0 && (
        <ul className="mt-3 divide-y divide-border/60 rounded-3xl bg-surface px-4">
          {sites.map((s) => (
            <li key={s.domain} className="flex items-center gap-3 py-3">
              <span className="min-w-0 flex-1 truncate font-semibold">{s.domain}</span>
              <button type="button" onClick={() => remove(s.domain)} className="rounded-full border-[1.5px] border-border px-4 py-2 text-sm font-semibold">
                {t("moderation.unblock")}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Looks publiés dont la photo n'a pas pu être vérifiée (quota gratuit épuisé, panne) : à regarder à la main. */
type ProfileImage = { check_id: number; bucket: "avatars" | "banners"; path: string; url: string; user_id: string; username: string; created_at: string };

/** Photos de profil et bannières que la vérification automatique n'a pas pu analyser : vérifiées par une personne. */
function UnverifiedProfileImages() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [toRemove, setToRemove] = useState<ProfileImage | null>(null);
  const { data: items } = useQuery({
    queryKey: ["unverified-profile-images"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("unverified_profile_images" as never);
      if (error) throw error;
      return (data ?? []) as ProfileImage[];
    },
  });

  async function ok(it: ProfileImage) {
    const { error } = await supabase.rpc("mark_image_reviewed" as never, { p_check: it.check_id } as never);
    if (error) return toast.error(error.message);
    qc.invalidateQueries({ queryKey: ["unverified-profile-images"] });
  }

  async function remove(it: ProfileImage) {
    const { data: path, error } = await supabase.rpc("remove_profile_image" as never, { p_check: it.check_id } as never);
    if (error) return toast.error(error.message);
    await supabase.storage.from(it.bucket).remove([path as unknown as string]);
    toast.success(t("imageCheck.profileRemoved"));
    qc.invalidateQueries({ queryKey: ["unverified-profile-images"] });
    qc.invalidateQueries({ queryKey: ["admin-log"] });
  }

  if (!items || items.length === 0) return null;
  return (
    <section className="mt-6">
      <h3 className="text-lg font-bold">{t("imageCheck.profileTitle")}</h3>
      <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {items.map((it) => (
          <li key={it.check_id} className="overflow-hidden rounded-2xl bg-surface">
            <div className={`${it.bucket === "avatars" ? "aspect-square" : "aspect-[3/1]"} bg-card`}>
              <img src={it.url} alt="" className="h-full w-full object-cover" />
            </div>
            <div className="p-2.5">
              <p className="truncate text-[13px] font-semibold">@{it.username}</p>
              <p className="truncate text-[11px] text-foreground/55">{it.bucket === "avatars" ? t("imageCheck.avatar") : t("imageCheck.banner")}</p>
              <div className="mt-2 flex gap-1.5">
                <button type="button" onClick={() => ok(it)} className="flex h-9 flex-1 items-center justify-center gap-1 rounded-full bg-ink text-[13px] font-semibold text-surface">
                  <Check className="h-3.5 w-3.5" aria-hidden="true" /> {t("imageCheck.ok")}
                </button>
                <button type="button" onClick={() => setToRemove(it)} aria-label={t("moderation.remove")} className="flex h-9 w-9 items-center justify-center rounded-full border-[1.5px] border-destructive/40 text-destructive">
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <AlertDialog open={!!toRemove} onOpenChange={(o) => !o && setToRemove(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("imageCheck.profileRemoveTitle")}</AlertDialogTitle>
            <AlertDialogDescription>{t("imageCheck.profileRemoveDesc")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("dashboard.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (toRemove) void remove(toRemove);
                setToRemove(null);
              }}
            >
              {t("moderation.remove")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}

function UnverifiedPhotos({ onRemove }: { onRemove: (postId: string) => Promise<void> | void }) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const { data: items } = useUnverifiedPosts();
  const { data: quota } = useImageQuota();
  const [toRemove, setToRemove] = useState<string | null>(null);

  async function reviewed(it: { kind: string; check_id: number | null; post_id: string }) {
    const { error } =
      it.kind === "topic"
        ? await supabase.rpc("mark_post_topic_reviewed" as never, { p_post: it.post_id } as never)
        : await supabase.rpc("mark_image_reviewed" as never, { p_check: it.check_id } as never);
    if (error) {
      toast.error(error.message);
      return;
    }
    qc.invalidateQueries({ queryKey: ["unverified-posts"] });
    qc.invalidateQueries({ queryKey: ["image-quota"] });
  }

  return (
    <section className="mt-10">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-display text-2xl font-bold">{t("imageCheck.unverifiedTitle")}</h2>
        {quota && (
          <span className="shrink-0 text-xs font-semibold tabular-nums text-foreground/55">
            {quota.month_used}/{quota.month_limit} {t("imageCheck.thisMonth")}
          </span>
        )}
      </div>
      {!items || items.length === 0 ? (
        <p className="mt-3 text-sm text-foreground/55">{t("imageCheck.noneUnverified")}</p>
      ) : (
        <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {items.map((it) => (
            <li key={`${it.kind}-${it.check_id ?? it.post_id}`} className="overflow-hidden rounded-2xl bg-surface">
              <Link to="/post/$id" params={{ id: it.post_id }} className="block aspect-[3/4] bg-card">
                {it.cover_image && <img src={it.cover_image} alt={it.title} className="h-full w-full object-cover" />}
              </Link>
              <div className="p-2.5">
                <p className="truncate text-[13px] font-semibold">@{it.creator_username}</p>
                <p className="truncate text-[11px] text-foreground/55">{it.kind === "topic" ? t("imageCheck.kindTopic") : t("imageCheck.kindNudity")}</p>
                <div className="mt-2 flex gap-1.5">
                  <button type="button" onClick={() => reviewed(it)} className="flex h-9 flex-1 items-center justify-center gap-1 rounded-full bg-ink text-[13px] font-semibold text-surface">
                    <Check className="h-3.5 w-3.5" aria-hidden="true" /> {t("imageCheck.ok")}
                  </button>
                  <button type="button" onClick={() => setToRemove(it.post_id)} aria-label={t("moderation.remove")} className="flex h-9 w-9 items-center justify-center rounded-full border-[1.5px] border-destructive/40 text-destructive">
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      <AlertDialog open={!!toRemove} onOpenChange={(o) => !o && setToRemove(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("dashboard.deletePostTitle")}</AlertDialogTitle>
            <AlertDialogDescription className="sr-only">{t("dashboard.deletePostTitle")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("dashboard.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                if (toRemove) await onRemove(toRemove);
                setToRemove(null);
                qc.invalidateQueries({ queryKey: ["unverified-posts"] });
                qc.invalidateQueries({ queryKey: ["image-quota"] });
              }}
            >
              {t("dashboard.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}

/** Journal des actions admin (enregistré automatiquement par le serveur). */
function AdminLog() {
  const { t } = useTranslation();
  const { data } = useQuery({
    queryKey: ["admin-log"],
    queryFn: async () => {
      const { data: rows, error } = await supabase.rpc("admin_action_log" as never, { p_limit: 30 } as never);
      if (error) throw error;
      return (rows ?? []) as { created_at: string; action: string; target: string | null; details: Record<string, string> | null }[];
    },
  });
  const label = (a: string): string => {
    const k = `adminLog.${a}` as TKey;
    const v = t(k);
    return v === k ? a : v;
  };
  return (
    <section className="mt-10">
      <h2 className="font-display text-2xl font-bold">{t("adminLog.title")}</h2>
      {!data || data.length === 0 ? (
        <p className="mt-3 text-sm text-foreground/55">{t("adminLog.empty")}</p>
      ) : (
        <ul className="mt-3 divide-y divide-border/60 rounded-3xl bg-surface px-4">
          {data.map((r, i) => (
            <li key={i} className="flex items-baseline gap-3 py-3 text-sm">
              <span className="w-24 shrink-0 text-xs tabular-nums text-foreground/55">
                {new Date(r.created_at).toLocaleString("fr-BE", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}
              </span>
              <span className="min-w-0 flex-1">
                <span className="font-semibold">{label(r.action)}</span>{" "}
                <span className="text-foreground/65">
                  {r.details?.username ? `@${r.details.username}` : r.details?.title ? `« ${r.details.title} »${r.details.creator ? ` (@${r.details.creator})` : ""}` : r.target ?? ""}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
