import { useEffect, useState } from "react";
import { UserRound } from "lucide-react";
import { toast } from "sonner";
import { useTranslation } from "@/lib/i18n";

/**
 * « Déjà un compte ? Ouvre le site dans Safari / Chrome » (comme Shopify, Linktree…).
 * Un lien touché dans Instagram / TikTok / Facebook / Snapchat s'ouvre dans le navigateur
 * intégré de l'appli, qui a sa propre mémoire : la personne y arrive déconnectée.
 * Montré seulement au moment de se connecter (page de connexion, fenêtre « Connecte-toi »),
 * jamais à l'arrivée : un nouveau visiteur sans compte n'a pas à le voir.
 */

type InApp = { app: string; os: "ios" | "android" | "other" };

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

/** target : page à ouvrir dans le vrai navigateur (par défaut, la page actuelle). */
export function InAppLoginHint({ target, className = "" }: { target?: string; className?: string }) {
  const { t } = useTranslation();
  const [inApp, setInApp] = useState<InApp | null>(null);

  // Détection côté téléphone seulement (le serveur ne connaît pas le navigateur)
  useEffect(() => setInApp(detectInApp(navigator.userAgent || "")), []);

  if (!inApp) return null;

  const browser = inApp.os === "ios" ? "Safari" : inApp.os === "android" ? "Chrome" : t("inApp.yourBrowser");
  const href = () => (target ? new URL(target, window.location.origin).href : window.location.href);
  const hint = () => t("inApp.manualHint").replace("{app}", inApp.app).replace("{browser}", browser);

  function open() {
    const url = escapeUrl(href(), inApp!.os);
    if (url) window.location.href = url;
    // Si rien ne s'est ouvert après un moment, on rappelle la méthode manuelle
    setTimeout(() => {
      if (document.visibilityState === "visible") toast(hint(), { duration: 8000 });
    }, 1500);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(href());
      toast.success(t("inApp.copied").replace("{browser}", browser));
    } catch {
      toast(hint(), { duration: 8000 });
    }
  }

  return (
    <div className={`rounded-2xl bg-ink p-4 text-left text-surface ${className}`}>
      <p className="flex items-start gap-2 text-sm leading-snug">
        <UserRound className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{t("inApp.text").replace("{app}", inApp.app).replace("{browser}", browser)}</span>
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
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
  );
}
