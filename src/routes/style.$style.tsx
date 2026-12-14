import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowRight, Search } from "lucide-react";
import { useTranslation, type TKey } from "@/lib/i18n";
import { fetchOutfits } from "@/lib/public-data";
import { STYLE_KEYS, isStyleKey, styleLabelKey, type StyleKey } from "@/lib/styles";
import { BRAND_NAME, DEFAULT_OG_IMAGE, absoluteUrl, clip } from "@/lib/site";
import { OutfitGrid } from "@/components/vitrine/OutfitCard";
import { EmptyBox } from "@/components/vitrine/EmptyBox";

// Une page par style, comme les pages « idées » de Pinterest : c'est elle qui répond sur Google
// aux recherches du type « look streetwear homme », « idée tenue old money », « tenue Y2K ».
// Titre, texte et données structurées propres à chaque style ; les looks viennent de la base.

export const MIN_LOOKS_TO_INDEX = 3;

// Titres et descriptions pour Google (français : la langue principale du site)
const SEO: Record<StyleKey, { label: string; title: string; description: string }> = {
  streetwear: {
    label: "streetwear",
    title: "Looks streetwear : idées de tenues avec le lien de chaque pièce",
    description: "Idées de tenues streetwear homme et femme vues sur TikTok et Instagram : hoodie, jean baggy, sneakers… avec le lien pour acheter chaque vêtement.",
  },
  casual: {
    label: "casual",
    title: "Looks casual : idées de tenues de tous les jours, pièce par pièce",
    description: "Idées de tenues casual pour tous les jours, portées par des créateurs TikTok et Instagram, avec le lien de chaque vêtement : pull, jean, baskets…",
  },
  chic: {
    label: "chic",
    title: "Looks chic : idées de tenues élégantes avec le lien de chaque pièce",
    description: "Idées de tenues chic et élégantes vues sur les réseaux : blazer, pantalon large, mocassins… Retrouve où acheter chaque pièce.",
  },
  "old-money": {
    label: "old money",
    title: "Looks old money : idées de tenues quiet luxury, pièce par pièce",
    description: "Le style old money (quiet luxury) en tenues complètes : polo en maille, chino, mocassins… avec le lien de chaque vêtement porté par les créateurs.",
  },
  minimal: {
    label: "minimal",
    title: "Looks minimal : idées de tenues minimalistes avec le lien de chaque pièce",
    description: "Idées de tenues minimalistes : basiques, couleurs neutres, coupes nettes. Des looks de créateurs avec le lien pour acheter chaque pièce.",
  },
  y2k: {
    label: "Y2K",
    title: "Looks Y2K : idées de tenues années 2000 avec le lien de chaque pièce",
    description: "Idées de tenues Y2K (style années 2000) vues sur TikTok : crop top, mini-jupe, baggy… avec le lien pour retrouver chaque vêtement.",
  },
  vintage: {
    label: "vintage",
    title: "Looks vintage : idées de tenues rétro avec le lien de chaque pièce",
    description: "Idées de tenues vintage et rétro : veste en cuir, jean flare, friperie… Des looks de créateurs avec le lien de chaque pièce.",
  },
  sport: {
    label: "sport",
    title: "Looks sport : idées de tenues sportswear avec le lien de chaque pièce",
    description: "Idées de tenues sport et sportswear : survêtement, sneakers, athleisure… portées par des créateurs, avec le lien de chaque vêtement.",
  },
};

export const Route = createFileRoute("/style/$style")({
  loader: async ({ params }) => {
    if (!isStyleKey(params.style)) throw notFound();
    const style = params.style;
    const outfits = await fetchOutfits({ style, sort: "trending", limit: 48 }).catch(() => []);
    return { style, outfits };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return { meta: [{ name: "robots", content: "noindex" }] };
    const { style, outfits } = loaderData;
    const seo = SEO[style];
    const url = absoluteUrl(`/style/${style}`);
    const jsonLd = {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "CollectionPage",
          name: seo.title,
          description: seo.description,
          url,
          isPartOf: { "@type": "WebSite", name: BRAND_NAME, url: absoluteUrl("/") },
        },
        {
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: BRAND_NAME, item: absoluteUrl("/") },
            { "@type": "ListItem", position: 2, name: `Looks ${seo.label}`, item: url },
          ],
        },
      ],
    };
    return {
      meta: [
        { title: `${seo.title} | ${BRAND_NAME}` },
        // Page trop pauvre pour Google tant qu'elle a moins de 3 looks (elle s'indexera toute seule ensuite)
        ...(outfits.length < MIN_LOOKS_TO_INDEX ? [{ name: "robots", content: "noindex, follow" }] : []),
        { name: "description", content: clip(seo.description) },
        { property: "og:title", content: seo.title },
        { property: "og:description", content: clip(seo.description) },
        { property: "og:url", content: url },
        { property: "og:image", content: outfits.find((o) => o.cover_image)?.cover_image ?? DEFAULT_OG_IMAGE },
      ],
      links: [{ rel: "canonical", href: url }],
      scripts: [{ type: "application/ld+json", children: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }],
    };
  },
  component: StylePage,
});

function StylePage() {
  const { t } = useTranslation();
  const { style, outfits } = Route.useLoaderData();
  const label = t(styleLabelKey(style));
  return (
    <main className="mx-auto max-w-7xl px-4 pt-6 md:px-6 md:pt-10">
      <nav aria-label={t("stylePage.breadcrumb")} className="text-sm text-foreground/60">
        <Link to="/" className="hover:text-foreground">
          {BRAND_NAME}
        </Link>{" "}
        / <span className="text-foreground">{t("stylePage.looks").replace("{style}", label)}</span>
      </nav>
      <h1 className="font-display fade-up mt-2 text-4xl font-bold md:text-5xl">{t(`stylePage.${style}H1` as TKey)}</h1>
      <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-foreground/75">{t(`stylePage.${style}Intro` as TKey)}</p>

      <div className="mt-5 flex flex-wrap gap-2">
        <Link
          to="/explorer"
          search={{ style }}
          className="inline-flex h-10 items-center gap-2 rounded-full bg-ink px-4 text-sm font-semibold text-surface"
        >
          <Search className="h-4 w-4" aria-hidden="true" /> {t("stylePage.searchIn").replace("{style}", label)}
        </Link>
      </div>

      <section className="mt-7" aria-label={t("stylePage.looks").replace("{style}", label)}>
        {outfits.length ? (
          <OutfitGrid outfits={outfits} />
        ) : (
          <EmptyBox text={t("stylePage.empty").replace("{style}", label)} />
        )}
      </section>

      <section className="mt-12 border-t border-border pt-8" aria-labelledby="other-styles">
        <h2 id="other-styles" className="font-display text-2xl font-bold">
          {t("stylePage.otherStyles")}
        </h2>
        <ul className="mt-4 flex flex-wrap gap-2">
          {STYLE_KEYS.filter((s) => s !== style).map((s) => (
            <li key={s}>
              <Link
                to="/style/$style"
                params={{ style: s }}
                className="inline-flex h-10 items-center rounded-full border border-border bg-surface px-4 text-sm font-semibold hover:border-foreground/40"
              >
                {t("stylePage.looks").replace("{style}", t(styleLabelKey(s)))}
              </Link>
            </li>
          ))}
        </ul>
        <Link to="/rejoindre" className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
          {t("stylePage.joinCta")} <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </section>
    </main>
  );
}
