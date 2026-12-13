import { Link } from "@tanstack/react-router";
import { useTranslation } from "@/lib/i18n";

/**
 * Onglets des résultats de recherche, comme « Articles / Membres » sur Vinted :
 * la même recherche, côté looks ou côté créateurs.
 */
export function SearchTabs({ active, q }: { active: "looks" | "creators"; q: string }) {
  const { t } = useTranslation();
  const tab = (on: boolean) =>
    `-mb-px border-b-2 px-1 pb-2.5 text-[15px] font-semibold transition-colors ${
      on ? "border-foreground text-foreground" : "border-transparent text-foreground/55 hover:text-foreground"
    }`;
  return (
    <nav aria-label={t("explore.tabsLabel")} className="mt-5 flex gap-6 border-b border-border">
      <Link to="/explorer" search={{ q }} replace className={tab(active === "looks")} aria-current={active === "looks" ? "page" : undefined}>
        {t("explore.tabLooks")}
      </Link>
      <Link to="/createurs" search={{ q }} replace className={tab(active === "creators")} aria-current={active === "creators" ? "page" : undefined}>
        {t("explore.tabCreators")}
      </Link>
    </nav>
  );
}
