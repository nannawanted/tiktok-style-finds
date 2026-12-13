import { createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { RetryBox } from "@/components/vitrine/InfiniteOutfitFeed";
import { useTranslation } from "@/lib/i18n";
import { cleanQuery, fetchCreators } from "@/lib/public-data";
import { isStyleKey, type StyleKey } from "@/lib/styles";
import { absoluteUrl, BRAND_COMPACT } from "@/lib/site";
import { CreatorGrid } from "@/components/vitrine/CreatorCard";
import { StyleChips } from "@/components/vitrine/StyleChips";
import { EmptyBox } from "@/components/vitrine/EmptyBox";
import { SearchTabs } from "@/components/vitrine/SearchTabs";

type SearchParams = { q?: string; style?: StyleKey };

export const Route = createFileRoute("/createurs")({
  validateSearch: (s: Record<string, unknown>): SearchParams => ({
    q: cleanQuery(s.q) || undefined,
    style: isStyleKey(s.style) ? s.style : undefined,
  }),
  loaderDeps: ({ search }) => ({ q: search.q ?? "", style: search.style ?? null }),
  // Réseau lent ou coupé : null = on affiche « Pas de connexion / Réessayer » au lieu d'une page d'erreur
  loader: ({ deps }) => fetchCreators({ q: deps.q, style: deps.style, limit: 60 }).catch(() => null),
  head: () => ({
    meta: [
      { title: `Créateurs mode francophones par style | ${BRAND_COMPACT}` },
      { name: "description", content: "Découvre les créateurs mode francophones par style : streetwear, clean girl, old money, Y2K… et retrouve toutes leurs tenues." },
      { property: "og:url", content: absoluteUrl("/createurs") },
    ],
    links: [{ rel: "canonical", href: absoluteUrl("/createurs") }],
  }),
  component: CreatorsPage,
});

function CreatorsPage() {
  const { t } = useTranslation();
  const navigate = useNavigate({ from: "/createurs" });
  const { q = "", style } = Route.useSearch();
  const creators = Route.useLoaderData();
  const router = useRouter();

  return (
    <main className="mx-auto max-w-7xl px-4 pt-6 md:px-6 md:pt-10">
      <div className="fade-up max-w-2xl">
        {q ? (
          <h1 className="font-display text-4xl font-bold md:text-5xl">
            <span className="text-foreground/60">{t("explore.resultsFor")}</span> « {q} »
          </h1>
        ) : (
          <h1 className="font-display text-4xl font-bold md:text-5xl">{t("creatorsPage.title")}</h1>
        )}
      </div>
      {/* La recherche se fait dans la barre du haut (réglée sur « Créateurs » ici), comme sur Vinted */}
      {q && <SearchTabs active="creators" q={q} />}

      <div className="sticky top-[var(--sticky-top,118px)] z-30 -mx-4 mt-3 bg-background/90 px-4 py-2.5 backdrop-blur-md transition-[top] duration-300 md:-mx-6 md:px-6">
        <StyleChips
          value={style ?? null}
          onChange={(s) => navigate({ search: (p) => ({ ...p, style: s ?? undefined }), resetScroll: false, replace: true })}
        />
      </div>

      <div className="mt-6">
        {creators === null ? (
          <RetryBox onRetry={() => void router.invalidate()} />
        ) : creators.length ? (
          <CreatorGrid creators={creators} />
        ) : (
          <EmptyBox text={t("creatorsPage.empty")} />
        )}
      </div>
    </main>
  );
}
