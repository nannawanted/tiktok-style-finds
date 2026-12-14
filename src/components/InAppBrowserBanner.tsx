import { useEffect, useState } from "react";
import { UserRound, X } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth-context";
import { useTranslation } from "@/lib/i18n";

/**
 * Bandeau « Ouvre le site dans ton navigateur » (comme Shopify, Linktree…).
 * Un lien touché dans Instagram / TikTok / Facebook / Snapchat s'ouvre dans le navigateur
 * intégré de l'appli, qui a sa propre mémoire : le visiteur y arrive déconnecté.
 * Affiché seulement dans ces navigateurs, et seulement si la personne n'est pas connectée.
 */

type InApp = { app: string; os: "ios" | "android" | "other" };
const DISMISS_KEY = "hf.inappBannerClosed";

function detectInApp(ua: string): InApp | null {
  const app = /Instagram/i.test(ua)
    ? "Instagram"
    : /musical_ly|BytedanceWebview|TikTok/i.test(ua)
      ? "TikTok"
      : /FBAN|FBAV|FB_IAB|FBIOS/i.test(ua)
        ? "Facebook"
        : /Snapchat/i.test(ua)
          ? "Snapchat"
          : null;
  if (!app) return null;
  const os = /iPhone|iPad|iPod/i.test(ua) ? "ios" : /Android/i.test(ua) ? "android" : "other";
  return { app, os };
}

/** Adresse qui demande au téléphone d'ouvrir la page dans le vrai navigateur. */
function escapeUrl(href: string, os: InApp["os"]): string | null {
  if (os === "ios") return `x-safari-${href}`; // Safari ; ignoré par certaines versions d'iOS / d'Instagram
  if (os === "android") {
    const u = new URL(href);
    // Navigateur par défaut du téléphone, avec retour sur la page si rien ne s'ouvre
    return `intent://${u.host}${u.pathname}${u.search}${u.hash}#Intent;scheme=https;S.browser_fallback_url=${encodeURIComponent(href)};end`;
  }
  return null;
}

export function InAppBrowserBanner() {
  const { user, loading } = useAuth();
  const { t } = useTranslation();
  const [inApp, setInApp] = useState<InApp | null>(null);
  const [closed, setClosed] = useState(true);

  // Détection côté téléphone seulement (le serveur ne connaît pas le navigateur)
  useEffect(() => {
    setInApp(detectInApp(navigator.userAgent || ""));
    try {
      setClosed(sessionStorage.getItem(DISMISS_KEY) === "1");
    } catch {
      setClosed(false);
    }
  }, []);

  if (!inApp || closed || loading || user) return null;

  const browser = inApp.os === "ios" ? "Safari" : inApp.os === "android" ? "Chrome" : t("inApp.yourBrowser");

  function close() {
    setClosed(true);
    try {
      sessionStorage.setItem(DISMISS_KEY, "1");
    } catch {
      /* stockage indisponible */
    }
  }

  function open() {
    const url = escapeUrl(window.location.href, inApp!.os);
    if (url) window.location.href = url;
    // Si rien ne s'est ouvert après un moment, on rappelle la méthode manuelle
    setTimeout(() => {
      if (document.visibilityState === "visible") toast(t("inApp.manualHint").replace("{app}", inApp!.app).replace("{browser}", browser), { duration: 8000 });
    }, 1500);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success(t("inApp.copied").replace("{browser}", browser));
    } catch {
      toast(t("inApp.manualHint").replace("{app}", inApp!.app).replace("{browser}", browser), { duration: 8000 });
    }
  }

  return (
    <div role="region" aria-label={t("inApp.regionLabel")} className="bg-ink text-surface">
      <div className="mx-auto flex max-w-7xl items-start gap-3 px-4 py-3 md:px-6">
        <UserRound className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="text-sm leading-snug">{t("inApp.text").replace("{app}", inApp.app).replace("{browser}", browser)}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {inApp.os !== "other" && (
              <button type="button" onClick={open} className="inline-flex h-9 items-center rounded-full bg-surface px-4 text-sm font-bold text-foreground">
                {t("inApp.open").replace("{browser}", browser)}
              </button>
            )}
            <button type="button" onClick={copy} className="inline-flex h-9 items-center rounded-full border border-surface/60 px-4 text-sm font-semibold">
              {t("inApp.copy")}
            </button>
          </div>
        </div>
        <button type="button" onClick={close} aria-label={t("inApp.close")} className="-mr-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover:bg-surface/10">
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
