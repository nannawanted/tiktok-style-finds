import { STYLE_KEYS, styleLabelKey } from "@/lib/styles";
import { Link, useRouterState } from "@tanstack/react-router";
import { SiInstagram, SiTiktok, SiX } from "react-icons/si";
import { SOCIAL_LINKS } from "@/lib/site";
import { useTranslation } from "@/lib/i18n";
import { Logo } from "./Logo";
import { openCookieSettings } from "./CookieConsent";

// Affiché en bas de TOUTES les pages du site (branché dans __root.tsx).
export function Footer() {
  const { t } = useTranslation();
  const path = useRouterState({ select: (s) => s.location.pathname });
  // Pages « appli » (comme Instagram) : pas de pied de page, pas d'espace vide en bas
  if (/^\/(dashboard|notifications|enregistres)(\/|$)/.test(path)) return null;
  const link = "text-foreground/70 hover:text-primary hover:underline";

  return (
    <footer data-no-print className="mt-10 border-t border-border/60">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 md:flex-row md:items-start md:justify-between md:px-6">
        <div className="max-w-sm">
          <Logo className="h-12" />
          <p className="mt-3 text-sm leading-relaxed text-foreground/70">
            {t("footer.partnershipCta")}{" "}
            <a href="mailto:contact@hurryfashion.com" className="font-semibold text-primary hover:underline">
              contact@hurryfashion.com
            </a>
          </p>
          <div className="mt-3 flex items-center gap-2.5">
            <a
              href={SOCIAL_LINKS.instagram}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-border bg-card shadow-sm transition-transform hover:-translate-y-0.5"
            >
              <SiInstagram className="h-6 w-6" style={{ color: "#E4405F" }} aria-hidden="true" />
            </a>
            <a
              href={SOCIAL_LINKS.tiktok}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="TikTok"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-border bg-card shadow-sm transition-transform hover:-translate-y-0.5"
            >
              <span className="relative block h-6 w-6 text-foreground" aria-hidden="true">
                <SiTiktok className="absolute inset-0 h-6 w-6" style={{ color: "#25F4EE", transform: "translate(-1px, -1px)" }} />
                <SiTiktok className="absolute inset-0 h-6 w-6" style={{ color: "#FE2C55", transform: "translate(1px, 1px)" }} />
                <SiTiktok className="absolute inset-0 h-6 w-6" />
              </span>
            </a>
            <a
              href={SOCIAL_LINKS.x}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="X"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-border bg-card text-foreground shadow-sm transition-transform hover:-translate-y-0.5"
            >
              <SiX className="h-6 w-6" aria-hidden="true" />
            </a>
          </div>
        </div>
        <nav className="flex flex-wrap gap-x-6 gap-y-3 text-sm">
          <Link to="/explorer" className={link}>
            {t("nav2.explore")}
          </Link>
          <Link to="/createurs" className={link}>
            {t("nav2.creators")}
          </Link>
          <Link to="/rejoindre" className={link}>
            {t("nav2.createPage")}
          </Link>
          <Link to="/legal" className={link}>
            {t("legal.hub")}
          </Link>
          <Link to="/confidentialite" className={link}>
            {t("footer.privacy")}
          </Link>
          <Link to="/conditions" className={link}>
            {t("footer.terms")}
          </Link>
          <Link to="/droits-auteur" className={link}>
            {t("copyright.footerLink")}
          </Link>
          <button type="button" onClick={openCookieSettings} className={link}>
            {t("cookies.manage")}
          </button>
          <a href="mailto:contact@hurryfashion.com" className={link}>
            Contact
          </a>
        </nav>
      </div>
      {/* Liens vers les pages par style : utiles aux visiteurs et à Google (comme le pied de page de Pinterest) */}
      <nav aria-label={t("stylePage.otherStyles")} className="mx-auto mt-6 flex max-w-7xl flex-wrap gap-x-5 gap-y-2 px-4 text-[13px] text-foreground/60 md:px-6">
        {STYLE_KEYS.map((s) => (
          <Link key={s} to="/style/$style" params={{ style: s }} className="hover:text-foreground hover:underline">
            {t("stylePage.looks").replace("{style}", t(styleLabelKey(s)))}
          </Link>
        ))}
      </nav>
    </footer>
  );
}
