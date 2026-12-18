import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useRouter, useRouterState } from "@tanstack/react-router";
import { Search, ChevronDown, Menu, Heart, LayoutGrid, Users, Compass, LogOut, Bell, ArrowLeft, History, X } from "lucide-react";
import { REPORT_ALERT_THRESHOLD, quotaNearlyUsed, useCopyrightQueue, useImageQuota, useModerationNotices, useModerationQueue, useNotifications } from "@/lib/social";
import { toast } from "sonner";
import { Logo } from "./Logo";
import { LanguageSwitch } from "./LanguageSwitch";
import { useAuth } from "@/lib/auth-context";
import { useTranslation } from "@/lib/i18n";
import { supabase } from "@/integrations/supabase/client";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { openCookieSettings } from "@/components/CookieConsent";
import { useQuery } from "@tanstack/react-query";
import { cleanQuery, fetchCreators, logSearchClick, searchOutfits } from "@/lib/public-data";
import { searchCompletions } from "@/lib/visual-concepts";
import { normalizeTag } from "@/lib/tags";
import { Avatar } from "@/components/vitrine/OutfitCard";

import { BRAND_COMPACT } from "@/lib/site";
type SearchScope = "looks" | "creators";

// Recherches récentes (comme Vinted / Instagram) : gardées seulement sur cet appareil,
// jamais envoyées au serveur. Le navigateur peut refuser le stockage : on ignore alors.
type Recent = { q: string; scope: SearchScope };
const RECENT_KEY = "hf.recentSearches";
const RECENT_MAX = 8;
function readRecent(): Recent[] {
  try {
    const raw = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((r): r is Recent => r && typeof r.q === "string" && (r.scope === "looks" || r.scope === "creators"))
      .map((r) => ({ q: r.q.slice(0, 60), scope: r.scope }))
      .slice(0, RECENT_MAX);
  } catch {
    return [];
  }
}
function writeRecent(list: Recent[]) {
  try {
    if (list.length) localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, RECENT_MAX)));
    else localStorage.removeItem(RECENT_KEY);
  } catch {
    /* stockage indisponible (navigation privée…) */
  }
}

function SearchBox({ className = "" }: { className?: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  // Comme Vinted (« Articles / Membres ») : la barre cherche des looks ou des créateurs,
  // réglée d'office selon la page où l'on est (page Créateurs = créateurs).
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const pageScope: SearchScope = pathname === "/createurs" ? "creators" : "looks";
  const currentQ = useRouterState({
    select: (s) =>
      s.location.pathname === "/explorer" || s.location.pathname === "/createurs" ? String((s.location.search as { q?: string }).q ?? "") : "",
  });
  const [scope, setScope] = useState<SearchScope>(pageScope);
  useEffect(() => setScope(pageScope), [pageScope]);
  const [q, setQ] = useState(currentQ);
  const [open, setOpen] = useState(false);
  const [debounced, setDebounced] = useState("");
  const [recent, setRecent] = useState<Recent[]>([]);
  useEffect(() => setRecent(readRecent()), []);
  useEffect(() => setQ(currentQ), [currentQ]);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(cleanQuery(q)), 250);
    return () => clearTimeout(id);
  }, [q]);

  // Suggestions en direct pendant la frappe (créateurs + tenues)
  const suggestions = useQuery({
    queryKey: ["search-suggest", scope, debounced],
    enabled: debounced.length >= 2,
    staleTime: 30_000,
    queryFn: async () => {
      if (scope === "creators") {
        return { creators: await fetchCreators({ q: debounced, limit: 6 }), outfits: [] as Awaited<ReturnType<typeof searchOutfits>>, terms: [] as string[] };
      }
      const [creators, outfits, tags] = await Promise.all([
        fetchCreators({ q: debounced, limit: 3 }),
        searchOutfits(debounced, null, 4),
        supabase
          .rpc("popular_tags" as never, { p_prefix: normalizeTag(debounced.replace(/\s+/g, "")), p_limit: 3 } as never)
          .then(({ data }) => ((data ?? []) as { tag: string }[]).map((r) => `#${r.tag}`)),
      ]);
      // Recherches proposées (comme Pinterest) : vocabulaire + hashtags populaires
      const terms = [...new Set([...searchCompletions(debounced, 5), ...tags])].slice(0, 7);
      return { creators, outfits, terms };
    },
  });

  function closeMenu() {
    setOpen(false);
    (document.activeElement as HTMLElement | null)?.blur();
  }

  function saveRecent(list: Recent[]) {
    setRecent(list);
    writeRecent(list);
  }

  function go(value = q, where: SearchScope = scope) {
    setOpen(false);
    (document.activeElement as HTMLElement | null)?.blur();
    setQ(value);
    setScope(where);
    const clean = value.trim() || undefined;
    if (clean) {
      const key = clean.toLowerCase();
      saveRecent([{ q: clean, scope: where }, ...readRecent().filter((r) => !(r.q.toLowerCase() === key && r.scope === where))]);
    }
    if (where === "creators") navigate({ to: "/createurs", search: { q: clean } });
    else navigate({ to: "/explorer", search: { q: clean } });
  }

  const data = suggestions.data;
  const show = open && debounced.length >= 2;
  const showRecent = open && q.trim().length < 2 && recent.length > 0;
  const empty = data && data.creators.length === 0 && data.outfits.length === 0 && data.terms.length === 0;

  return (
    <form
      role="search"
      className={`relative ${className}`}
      onSubmit={(e) => {
        e.preventDefault();
        go();
      }}
      onBlur={(e) => {
        // Petit délai avant de fermer : sur téléphone, le toucher d'une suggestion doit
        // avoir le temps d'être pris en compte (sinon le menu disparaît sous le doigt).
        const form = e.currentTarget;
        if (form.contains(e.relatedTarget as Node | null)) return;
        setTimeout(() => {
          if (!form.contains(document.activeElement)) setOpen(false);
        }, 200);
      }}
    >
      <div className="flex h-11 items-center rounded-full border border-border bg-surface transition-colors focus-within:border-foreground/50">
        <label className="relative flex h-full shrink-0 items-center">
          <span className="sr-only">{t("nav2.scopeLabel")}</span>
          <select
            value={scope}
            onChange={(e) => {
              setScope(e.target.value as SearchScope);
              setOpen(true);
            }}
            className="h-full cursor-pointer appearance-none rounded-l-full bg-transparent pl-4 pr-7 text-sm font-semibold text-foreground outline-none"
          >
            <option value="looks">{t("nav2.scopeLooks")}</option>
            <option value="creators">{t("nav2.scopeCreators")}</option>
          </select>
          <ChevronDown className="pointer-events-none absolute right-2 h-3.5 w-3.5 text-foreground/60" aria-hidden="true" />
        </label>
        <span className="h-5 w-px shrink-0 bg-border" aria-hidden="true" />
        <label className="flex h-full min-w-0 flex-1 items-center gap-2.5 pl-3 pr-4">
          <Search className="h-[18px] w-[18px] shrink-0 text-secondary" aria-hidden="true" />
          <span className="sr-only">{t("nav2.searchLabel")}</span>
          <input
            type="search"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
            placeholder={scope === "creators" ? t("creatorsPage.searchPlaceholder") : t("nav2.searchPlaceholder")}
            enterKeyHint="search"
            maxLength={60}
            autoComplete="off"
            className="w-full min-w-0 bg-transparent text-[15px] text-foreground outline-none placeholder:text-foreground/50"
          />
        </label>
      </div>
      {show && (
        <div
          // Garde le champ actif pendant le clic sur une suggestion, sans bloquer le toucher :
          // onMouseDown (méthode des barres de recherche Google / Algolia / Downshift), car
          // bloquer onPointerDown peut empêcher le « clic » au doigt sur certains téléphones.
          onMouseDown={(e) => e.preventDefault()}
          className="absolute inset-x-0 top-[calc(100%+6px)] z-50 max-h-[70vh] overflow-y-auto rounded-3xl border border-border bg-surface p-2 shadow-[var(--shadow-card-hover)]"
        >
          {suggestions.isLoading && <p className="px-3 py-3 text-sm text-foreground/60">…</p>}
          {empty && <p className="px-3 py-3 text-sm text-foreground/60">{scope === "creators" ? t("explore.noCreators") : t("explore.noOutfits")}</p>}
          {data && data.terms.length > 0 && (
            <div className="pb-1">
              {data.terms.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => go(term)}
                  className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left hover:bg-card"
                >
                  <Search className="h-4 w-4 shrink-0 text-foreground/45" aria-hidden="true" />
                  <span className="truncate text-[15px] font-semibold">{term}</span>
                </button>
              ))}
            </div>
          )}
          {data && data.creators.length > 0 && (
            <div className="pb-1">
              <p className="px-3 pb-1 pt-2 text-[11px] font-bold uppercase tracking-wider text-foreground/50">{t("explore.creators")}</p>
              {data.creators.map((c) => (
                <Link
                  key={c.id}
                  to="/@{$username}"
                  params={{ username: c.username }}
                  onClick={closeMenu}
                  className="flex items-center gap-3 rounded-2xl px-3 py-2 hover:bg-card"
                >
                  <Avatar src={c.profile_image} name={c.username} className="h-9 w-9" />
                  <span className="truncate font-semibold">@{c.username}</span>
                </Link>
              ))}
            </div>
          )}
          {data && data.outfits.length > 0 && (
            <div className="pb-1">
              <p className="px-3 pb-1 pt-2 text-[11px] font-bold uppercase tracking-wider text-foreground/50">{t("explore.outfits")}</p>
              {data.outfits.map((o) => (
                <Link
                  key={o.id}
                  to="/post/$id"
                  params={{ id: o.id }}
                  onClick={() => {
                    logSearchClick(debounced, o.id);
                    closeMenu();
                  }}
                  className="flex items-center gap-3 rounded-2xl px-3 py-2 hover:bg-card"
                >
                  <span className="h-11 w-9 shrink-0 overflow-hidden rounded-lg bg-card">
                    {(o.cover_thumb || o.cover_image) && <img src={o.cover_thumb || o.cover_image || ""} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover" />}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold">{o.title}</span>
                    <span className="block truncate text-xs text-foreground/60">@{o.creator_username}</span>
                  </span>
                </Link>
              ))}
            </div>
          )}
          <button type="button" onClick={() => go()} className="mt-1 w-full rounded-2xl px-3 py-2.5 text-left text-sm font-bold text-primary hover:bg-card">
            {t("explore.resultsFor")} « {q.trim()} » →
          </button>
        </div>
      )}
      {showRecent && (
        <div
          onMouseDown={(e) => e.preventDefault()}
          className="absolute inset-x-0 top-[calc(100%+6px)] z-50 max-h-[70vh] overflow-y-auto rounded-3xl border border-border bg-surface p-2 shadow-[var(--shadow-card-hover)]"
        >
          <div className="flex items-center justify-between px-3 pb-1 pt-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-foreground/50">{t("nav2.recentTitle")}</p>
            <button type="button" onClick={() => saveRecent([])} className="rounded-full px-2 py-1 text-xs font-semibold text-primary hover:bg-card">
              {t("nav2.recentClear")}
            </button>
          </div>
          {recent.map((r) => (
            <div key={`${r.scope}:${r.q}`} className="flex items-center rounded-2xl hover:bg-card">
              <button type="button" onClick={() => go(r.q, r.scope)} className="flex min-w-0 flex-1 items-center gap-3 px-3 py-2.5 text-left">
                <History className="h-4 w-4 shrink-0 text-foreground/45" aria-hidden="true" />
                <span className="truncate text-[15px] font-semibold">{r.q}</span>
                <span className="shrink-0 text-xs text-foreground/50">· {r.scope === "creators" ? t("nav2.scopeCreators") : t("nav2.scopeLooks")}</span>
              </button>
              <button
                type="button"
                onClick={() => saveRecent(recent.filter((x) => x !== r))}
                aria-label={t("nav2.recentRemove").replace("{q}", r.q)}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-foreground/50 hover:text-foreground"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      )}
    </form>
  );
}

function NotificationBell({ className = "" }: { className?: string }) {
  const { t } = useTranslation();
  const { data } = useNotifications();
  const { data: alerts } = useModerationQueue(REPORT_ALERT_THRESHOLD);
  const { data: notices } = useModerationNotices();
  // Admin : les looks signalés 3 fois comptent dans la pastille ; créateur : les messages de modération
  const { data: quota } = useImageQuota();
  const { data: copyright } = useCopyrightQueue();
  const unread =
    (data?.filter((n) => !n.read_at).length ?? 0) +
    (alerts?.length ?? 0) +
    (notices?.filter((n) => !n.read_at).length ?? 0) +
    (quotaNearlyUsed(quota) ? 1 : 0) +
    (quota?.unverified_open ? 1 : 0) +
    (copyright?.length ?? 0);
  return (
    <Link
      to="/notifications"
      aria-label={unread ? `${t("engage.notifications")} (${unread})` : t("engage.notifications")}
      className={`relative flex h-11 w-11 items-center justify-center rounded-full hover:bg-surface ${className}`}
    >
      <Bell className="h-5 w-5" aria-hidden="true" />
      {unread > 0 && (
        <span className="absolute right-1 top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[11px] font-bold text-primary-foreground">
          {unread > 9 ? "9+" : unread}
        </span>
      )}
    </Link>
  );
}

// Pages qui ont déjà leur propre flèche « retour » dans la page
const OWN_BACK = [/^\/post\//, /^\/dashboard\/(post|settings|moderation|dossier|stats|stats-marques|rapport-marque)(\/|$)/];

export function Header() {
  const { user, loading } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const router = useRouter();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  // Flèche « retour » sur toutes les pages sauf l'accueil (comme dans les applis)
  const showBack = pathname !== "/" && !OWN_BACK.some((r) => r.test(pathname));
  function goBack() {
    // Arrivé directement sur la page (lien partagé) : pas de page précédente, on va à l'accueil
    if (router.history.canGoBack()) router.history.back();
    else navigate({ to: "/" });
  }
  const [open, setOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const [hidden, setHidden] = useState(false);

  // Comme Instagram : l'en-tête se cache quand on descend et revient quand on remonte,
  // pour laisser plus de place aux tenues. Les barres « collantes » suivent (--sticky-top).
  useEffect(() => {
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      const dy = y - lastY;
      if (Math.abs(dy) < 6) return;
      // Seul un champ de recherche en cours de saisie garde la barre affichée
      // (après le menu, le téléphone remet le « focus » sur le bouton menu : ça ne doit pas bloquer)
      const el = document.activeElement;
      const typing = !!el && headerRef.current?.contains(el) && (el.tagName === "INPUT" || el.tagName === "TEXTAREA");
      setHidden(dy > 0 && y > 160 && !typing);
      lastY = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    // Caché : les barres de filtres remontent aussi hors de l'écran (valeur négative),
    // donc toute la barre du haut disparaît d'un bloc et revient d'un bloc.
    const apply = () => document.documentElement.style.setProperty("--sticky-top", hidden ? "-200px" : `${el.offsetHeight}px`);
    apply();
    const ro = new ResizeObserver(apply);
    ro.observe(el);
    document.documentElement.toggleAttribute("data-scrolling-down", hidden);
    return () => ro.disconnect();
  }, [hidden]);

  async function signOut() {
    await supabase.auth.signOut();
    toast.success(t("nav2.logout"));
    navigate({ to: "/" });
  }

  const navLink =
    "rounded-full px-3 py-2 text-[15px] font-semibold text-foreground/85 transition-colors hover:bg-surface hover:text-foreground [&.active]:text-primary";

  return (
    <header
      ref={headerRef}
      data-no-print
      className={`sticky top-0 z-50 w-full border-b border-border/50 bg-background/90 backdrop-blur-md transition-transform duration-300 ${hidden && !open ? "-translate-y-full" : ""}`}
    >
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-2 md:gap-5 md:px-6">
        {showBack && (
          <button
            type="button"
            onClick={goBack}
            aria-label={t("studio.back")}
            className="-ml-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-surface"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </button>
        )}
        <Link
          to="/"
          aria-label={`${BRAND_COMPACT}`}
          className="shrink-0"
          onClick={(e) => {
            // Comme le logo d'Instagram ou de X : déjà sur l'accueil → on remonte tout en haut
            if (pathname === "/") {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: "smooth" });
            }
          }}
        >
          <Logo className="h-12 md:h-14" />
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          <Link to="/explorer" className={navLink}>
            {t("nav2.explore")}
          </Link>
          <Link to="/createurs" className={navLink}>
            {t("nav2.creators")}
          </Link>
        </nav>

        <SearchBox className="hidden flex-1 md:block" />

        <div className="ml-auto hidden items-center gap-2 md:flex">
          <LanguageSwitch />
          {loading ? null : user ? (
            <>
              <NotificationBell />
              <Link to="/enregistres" className={navLink} aria-label={t("nav2.saved")}>
                <Heart className="h-5 w-5" aria-hidden="true" />
              </Link>
              <Link to="/dashboard" className={navLink}>
                {t("nav2.myPage")}
              </Link>
              <button type="button" onClick={signOut} className={navLink} aria-label={t("nav2.logout")}>
                <LogOut className="h-5 w-5" aria-hidden="true" />
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className={navLink}>
                {t("nav2.login")}
              </Link>
              <Link
                to="/rejoindre"
                className="rounded-full bg-primary px-5 py-2.5 text-[15px] font-bold text-primary-foreground shadow-sm transition-all hover:-translate-y-0.5 hover:bg-primary/90"
              >
                {t("nav2.createPage")}
              </Link>
            </>
          )}
        </div>

        {/* Langue visible directement sur téléphone (pas cachée dans le menu) */}
        <LanguageSwitch compact className="ml-auto md:hidden" />
        {user && <NotificationBell className="md:hidden" />}
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <button
              type="button"
              aria-label={t("nav2.menu")}
              className="flex h-11 w-11 items-center justify-center rounded-full bg-surface md:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
          </SheetTrigger>
          <SheetContent side="right" className="w-[85vw] max-w-sm border-border bg-background">
            <SheetTitle className="sr-only">{t("nav2.menu")}</SheetTitle>
            <div className="mt-6 flex items-center justify-between">
              <Logo className="h-12" />
              <LanguageSwitch />
            </div>
            <nav className="mt-8 flex flex-col gap-1" onClick={() => setOpen(false)}>
              <Link to="/explorer" className="flex items-center gap-3 rounded-2xl px-3 py-3 text-lg font-semibold hover:bg-surface">
                <Compass className="h-5 w-5 text-primary" aria-hidden="true" /> {t("nav2.explore")}
              </Link>
              <Link to="/createurs" className="flex items-center gap-3 rounded-2xl px-3 py-3 text-lg font-semibold hover:bg-surface">
                <Users className="h-5 w-5 text-primary" aria-hidden="true" /> {t("nav2.creators")}
              </Link>
              {user && (
                <>
                  <Link to="/enregistres" className="flex items-center gap-3 rounded-2xl px-3 py-3 text-lg font-semibold hover:bg-surface">
                    <Heart className="h-5 w-5 text-primary" aria-hidden="true" /> {t("nav2.saved")}
                  </Link>
                  <Link to="/dashboard" className="flex items-center gap-3 rounded-2xl px-3 py-3 text-lg font-semibold hover:bg-surface">
                    <LayoutGrid className="h-5 w-5 text-primary" aria-hidden="true" /> {t("nav2.myPage")}
                  </Link>
                </>
              )}
            </nav>
            <div className="mt-8 flex flex-col gap-3">
              {loading ? null : user ? (
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    signOut();
                  }}
                  className="h-12 rounded-full border border-border font-bold"
                >
                  {t("nav2.logout")}
                </button>
              ) : (
                <>
                  <Link to="/rejoindre" onClick={() => setOpen(false)} className="flex h-12 items-center justify-center rounded-full bg-primary font-bold text-primary-foreground">
                    {t("nav2.createPage")}
                  </Link>
                  <Link to="/login" onClick={() => setOpen(false)} className="flex h-12 items-center justify-center rounded-full border border-border font-bold">
                    {t("nav2.login")}
                  </Link>
                </>
              )}
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  openCookieSettings();
                }}
                className="mt-2 text-sm text-foreground/60 underline underline-offset-4"
              >
                {t("cookies.manage")}
              </button>
            </div>
          </SheetContent>
        </Sheet>
      </div>
      <div className="px-4 pb-2.5 md:hidden">
        <SearchBox />
      </div>
    </header>
  );
}
