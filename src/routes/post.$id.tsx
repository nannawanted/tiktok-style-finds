import { useEffect, useState } from "react";
import { AFFILIATE_ENABLED } from "@/lib/features";
import { createFileRoute, Link, notFound, useRouter } from "@tanstack/react-router";
import { ArrowLeft, ArrowUpRight, Camera, ChevronDown, Info, Eye, PackageX, Store } from "lucide-react";
import { refreshPostStock } from "@/lib/stock";
import { ReportButton } from "@/components/vitrine/ReportButton";
import { VideoSourceIcon, videoPlatform } from "@/components/vitrine/VideoSourceIcon";
import { compactCount, deviceId, viewSource } from "@/lib/views";
import { logLookOpen } from "@/lib/profile-search";
import { supabase } from "@/integrations/supabase/client";
import { useTranslation } from "@/lib/i18n";
import { fetchMoreLikeThis, fetchOutfit } from "@/lib/public-data";
import { styleLabelKey } from "@/lib/styles";
import { absoluteUrl, clip, DEFAULT_OG_IMAGE, outfitPath, profilePath, SITE_NAME, BRAND_COMPACT } from "@/lib/site";
import { ShareButton } from "@/components/ShareButton";
import { pinDescription, pinterestSaveUrl } from "@/lib/pinterest";
import { Avatar } from "@/components/vitrine/OutfitCard";
import { SaveButton } from "@/components/vitrine/SaveButton";
import { FollowButton } from "@/components/vitrine/FollowButton";
import { MadeWithBanner } from "@/components/vitrine/MadeWith";
import { DoubleTapLike } from "@/components/vitrine/DoubleTapLike";
import { InfiniteOutfitFeed } from "@/components/vitrine/InfiniteOutfitFeed";
import { AddToCollectionButton } from "@/components/vitrine/AddToCollectionButton";

function openVideo(url: string) {
  const w = window.open(url, "_blank");
  if (w) w.opener = null;
  else window.location.href = url; // nouvel onglet bloqué : on ouvre dans la même page
}

export const Route = createFileRoute("/post/$id")({
  loader: async ({ params }) => {
    const data = await fetchOutfit(params.id);
    if (!data) throw notFound();
    return data;
  },
  head: ({ loaderData, params }) => {
    if (!loaderData) return { meta: [{ title: `Tenue | ${SITE_NAME}` }, { name: "robots", content: "noindex" }] };
    const { post, products } = loaderData;
    const brands = [...new Set(products.map((p) => p.brand).filter(Boolean))].slice(0, 4).join(", ");
    const pieceNames = products.slice(0, 4).map((p) => p.name).join(", ");
    const title = `${post.title}, par @${post.creator_username} | ${SITE_NAME}`;
    const description = clip(
      `Les ${products.length} pièce${products.length > 1 ? "s" : ""} de la tenue « ${post.title} » de @${post.creator_username}` +
        (pieceNames ? ` : ${pieceNames}` : "") +
        (brands ? ` (${brands})` : "") +
        ", avec le lien de chaque vêtement.",
    );
    const url = absoluteUrl(outfitPath(params.id));
    const image = post.cover_image ?? DEFAULT_OG_IMAGE;
    const jsonLd = {
      "@context": "https://schema.org",
      "@type": "CreativeWork",
      name: post.title,
      url,
      image,
      dateCreated: post.created_at ?? undefined,
      author: { "@type": "Person", name: `@${post.creator_username}`, url: absoluteUrl(profilePath(post.creator_username)) },
      hasPart: products.map((p) => ({ "@type": "Product", name: p.name, ...(p.brand ? { brand: { "@type": "Brand", name: p.brand } } : {}), ...(p.image_url ? { image: p.image_url } : {}) })),
    };
    return {
      meta: [
        { title },
        { name: "description", content: description },
        // Infos lues par Pinterest pour les « épingles enrichies » (titre, description, site, date)
        { property: "og:type", content: "article" },
        { property: "og:site_name", content: BRAND_COMPACT },
        { property: "og:locale", content: "fr_FR" },
        { property: "og:title", content: `${post.title}, par @${post.creator_username}` },
        { property: "og:description", content: description },
        { property: "og:url", content: url },
        { property: "og:image", content: image },
        { property: "og:image:alt", content: `Tenue « ${post.title} » de @${post.creator_username}` },
        ...(post.created_at ? [{ property: "article:published_time", content: post.created_at }] : []),
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:image", content: image },
      ],
      links: [{ rel: "canonical", href: url }],
      scripts: [{ type: "application/ld+json", children: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }],
    };
  },
  component: OutfitPage,
  notFoundComponent: NotFoundOutfit,
});

function NotFoundOutfit() {
  const { t } = useTranslation();
  return (
    <main className="mx-auto flex max-w-md flex-col items-center gap-5 px-4 py-24 text-center">
      <p className="text-lg text-foreground/75">{t("outfit.notFound")}</p>
      <Link to="/" className="rounded-full bg-ink px-6 py-3 font-bold text-surface">
        {t("root.backHome")}
      </Link>
    </main>
  );
}

function hostOf(url: string | null) {
  if (!url) return "";
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

function OutfitPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const { id } = Route.useParams();
  const { post, products: loaded, creator } = Route.useLoaderData();
  // Stock revérifié en arrière-plan (au plus une fois par jour et par pièce)
  const [stock, setStock] = useState<Record<string, string>>({});
  useEffect(() => {
    setStock({});
    refreshPostStock({ data: { postId: id } })
      .then((r) => setStock(Object.fromEntries(r.changed.map((c) => [c.id, c.stock ?? ""]))))
      .catch(() => undefined);
  }, [id]);
  const products = loaded.map((p) => (stock[p.id] ? { ...p, stock_status: stock[p.id] } : p));

  // Vue comptée par le serveur, avec ses protections (voir src/lib/views.ts)
  useEffect(() => {
    const device = deviceId();
    void supabase.rpc("record_post_view" as never, { p_post: id, p_device: device, p_source: viewSource() } as never);
    // Sert à mettre le look qui buzze en haut de la page du créateur (« En ce moment »)
    logLookOpen(id, device);
  }, [id]);


  const pageUrl = absoluteUrl(outfitPath(id));
  const pinText = pinDescription(post, products, BRAND_COMPACT);


  return (
    <main className="mx-auto max-w-6xl overflow-x-clip px-4 pt-4 md:px-6 md:pt-8">
      <div className="mb-4 flex items-center justify-between">
        <button
          type="button"
          onClick={() => (window.history.length > 1 ? router.history.back() : router.navigate({ to: "/" }))}
          className="inline-flex h-11 items-center gap-1.5 rounded-full bg-surface px-4 text-sm font-semibold hover:bg-card"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> {t("outfit.back")}
        </button>
      </div>

      {post.hidden_at && (
        <p role="status" className="mb-4 rounded-2xl bg-destructive/10 px-4 py-3 text-sm font-semibold text-destructive">
          {t("moderation.hiddenBanner")}
        </p>
      )}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-8 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:gap-12">
        <div className="fade-up md:sticky md:top-24 md:self-start">
          <DoubleTapLike
            postId={id}
            className="overflow-hidden rounded-[28px] bg-secondary shadow-xl"
            // Un toucher n'importe où sur la photo = vidéo d'origine ; deux touchers = like
            onSingleTap={post.tiktok_url ? () => openVideo(post.tiktok_url!) : undefined}
          >
            {post.cover_image ? (
              <img
                src={post.cover_image}
                alt={`Tenue « ${post.title} » de @${post.creator_username}`}
                referrerPolicy="no-referrer"
                draggable={false}
                // Lus par le bouton Pinterest du navigateur : bonne description et bon lien pour l'épingle
                data-pin-description={pinText}
                data-pin-url={pageUrl}
                className="max-h-[78vh] w-full object-cover"
              />
            ) : (
              <div className="aspect-[9/14] w-full" />
            )}
            {post.cover_image && (
              // Bouton « Enregistrer » sur la photo, comme sur les sites mode et sur Pinterest lui-même
              <a
                href={pinterestSaveUrl({ url: pageUrl, media: post.cover_image, description: pinText })}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                onDoubleClick={(e) => e.stopPropagation()}
                aria-label={t("pin.saveLabel")}
                className="absolute right-4 top-4 z-10 inline-flex h-10 items-center gap-1.5 rounded-full bg-[#E60023] px-4 text-sm font-bold text-white shadow-lg transition-transform hover:scale-105 active:scale-95"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
                  <path d="M12 2a10 10 0 0 0-3.6 19.3c-.1-.8-.2-2 0-2.9l1.2-5s-.3-.6-.3-1.5c0-1.4.8-2.5 1.8-2.5.9 0 1.3.7 1.3 1.4 0 .9-.6 2.2-.9 3.4-.2 1 .5 1.9 1.6 1.9 1.9 0 3.3-2 3.3-4.9 0-2.5-1.8-4.3-4.4-4.3a4.6 4.6 0 0 0-4.8 4.6c0 .9.3 1.9.8 2.4.1.1.1.2.1.3l-.3 1.2c0 .2-.2.3-.4.2-1.4-.7-2.2-2.7-2.2-4.3 0-3.5 2.5-6.7 7.3-6.7 3.8 0 6.8 2.7 6.8 6.4 0 3.8-2.4 6.9-5.8 6.9-1.1 0-2.2-.6-2.5-1.3l-.7 2.6c-.3 1-1 2.2-1.4 2.9A10 10 0 1 0 12 2Z" />
                </svg>
                {t("pin.save")}
              </a>
            )}
            {post.tiktok_url ? (
              <a
                href={post.tiktok_url}
                target="_blank"
                rel="noopener noreferrer nofollow"
                onClick={(e) => e.stopPropagation()}
                className="group absolute bottom-4 left-4 z-10"
              >
                <span className="inline-flex items-center gap-2 rounded-full bg-ink/90 py-2 pl-2 pr-4 text-sm font-bold text-surface">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-surface/90 transition-transform group-hover:scale-110">
                    <VideoSourceIcon url={post.tiktok_url} className="h-4 w-4 text-foreground" />
                  </span>
                  {videoPlatform(post.tiktok_url) === "tiktok" ? t("outfit.watchOnTiktok") : videoPlatform(post.tiktok_url) === "instagram" ? t("outfit.watchOnInstagram") : t("outfit.watchOn")}
                </span>
              </a>
            ) : (
              <span className="pointer-events-none absolute bottom-4 left-4 inline-flex items-center gap-2 rounded-full bg-ink/90 py-2 pl-2 pr-4 text-sm font-bold text-surface">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-surface/90">
                  <Camera className="h-4 w-4 text-foreground" aria-hidden="true" />
                </span>
                {t("card.photo")}
              </span>
            )}
          </DoubleTapLike>
        </div>

        <div className="fade-up" style={{ animationDelay: "120ms" }}>
          <h1 className="font-display text-3xl font-bold leading-tight md:text-[44px]">{post.title}</h1>

          <div className="mt-4 flex items-center gap-3">
            <Link to="/@{$username}" params={{ username: post.creator_username }} className="flex min-w-0 flex-1 items-center gap-3">
              <span className="rounded-full p-[2px] ring-2 ring-primary">
                <Avatar src={creator?.profile_image ?? null} name={post.creator_username} className="h-10 w-10" />
              </span>
              <span className="min-w-0">
                <span className="block truncate font-bold hover:text-primary">@{post.creator_username}</span>
                {post.views > 0 && (
                  <span className="flex items-center gap-1 text-[13px] text-foreground/60">
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" /> {compactCount(post.views)} {post.views > 1 ? t("views.plural") : t("views.singular")}
                  </span>
                )}
              </span>
            </Link>
            {creator && <FollowButton creatorId={creator.id} tone="brand" />}
          </div>

          {post.styles.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-2">
              {post.styles.map((s) => (
                <li key={s}>
                  <Link to="/" search={{ style: s }} hash="tenues" className="rounded-full border border-border px-3 py-1 text-xs font-semibold text-foreground/80 hover:border-foreground/50">
                    {t(styleLabelKey(s))}
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {post.tags.length > 0 && (
            <p className="mt-3 flex flex-wrap gap-x-2.5 gap-y-1 text-sm font-semibold">
              {post.tags.map((tag) => (
                <Link key={tag} to="/explorer" search={{ q: `#${tag}` }} className="text-primary hover:underline">
                  #{tag}
                </Link>
              ))}
            </p>
          )}

          <h2 className="mt-8 text-lg font-bold">{t("outfit.pieces")}</h2>
          <div className="mt-3 flex flex-col gap-2.5">
            {products.length === 0 && <p className="text-foreground/70">{t("outfit.noPieces")}</p>}
            {products.map((p, i) => (
              <PieceRow key={p.id} p={p} i={i} />
            ))}
          </div>
          {/* Comme Google Shopping : le prix vient du site du vendeur et peut changer */}
          {products.some((p) => p.price) && <p className="mt-2 text-xs text-muted-foreground">{t("priceNote.text")}</p>}

          {products.length > 0 && (
            <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-foreground/50">
              <span className="inline-flex items-center gap-1">
                <Info className="h-3 w-3" aria-hidden="true" /> {AFFILIATE_ENABLED ? t("outfit.disclosureAffiliate") : t("outfit.disclosure")}
              </span>
              <ReportButton postId={id} />
            </p>
          )}

          <div className="mt-6 flex gap-2">
            <SaveButton postId={id} variant="wide" />
            <AddToCollectionButton postId={id} />
            <ShareButton
              title={post.title}
              text={`@${post.creator_username} sur ${BRAND_COMPACT}`}
              url={pageUrl}
              image={post.cover_image}
              pinText={pinText}
              label={t("outfit.share")}
              className="flex h-12 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full bg-ink px-3 text-[15px] font-semibold sm:gap-2 sm:text-base text-surface transition-colors hover:bg-ink/85"
              iconClassName="h-5 w-5"
            />
          </div>
          {products.length === 0 && (
            <p className="mt-3 text-xs text-foreground/65">
              <ReportButton postId={id} />
            </p>
          )}
        </div>
      </div>

      <MadeWithBanner className="mt-10" />

      <section className="mt-14">
        <h2 className="font-display mb-5 text-3xl font-bold">{t("engage.moreLikeThis")}</h2>
        <InfiniteOutfitFeed
          key={id}
          queryKey={["more-like-this", id]}
          fetchPage={(page) => fetchMoreLikeThis(id, post.styles, page)}
          excludeIds={[id]}
        />
      </section>

    </main>
  );
}

type Piece = ReturnType<typeof Route.useLoaderData>["products"][number];

/** Une pièce du look : lien vers la boutique, ou pièce pas vendue en ligne (avec l'explication du créateur). */
function PieceRow({ p, i }: { p: Piece; i: number }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const out = p.stock_status === "out_of_stock";
  const image = (
    <span className={`relative h-[72px] w-[72px] shrink-0 overflow-hidden rounded-xl bg-card ${out ? "opacity-60" : ""}`}>
      {p.image_url && (
        <>
          <img src={p.image_url} alt="" aria-hidden="true" loading="lazy" className="absolute inset-0 h-full w-full scale-125 object-cover blur-md" />
          <img src={p.image_url} alt={p.name} loading="lazy" className="relative h-full w-full object-contain object-center transition-transform duration-500 group-hover:scale-105" />
        </>
      )}
    </span>
  );
  const brandLine = (p.brand || (AFFILIATE_ENABLED && p.affiliate_link)) && (
    <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-secondary">
      {p.brand}
      {AFFILIATE_ENABLED && p.affiliate_link && <span className="rounded-full bg-ink px-1.5 py-px text-[9px] normal-case tracking-normal text-surface">{t("outfit.affiliateBadge")}</span>}
    </span>
  );
  const style = { animationDelay: `${200 + i * 60}ms` };

  if (!p.affiliate_link) {
    return (
      <div className="fade-up rounded-2xl bg-surface p-2.5 pr-3" style={style}>
        <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="group flex w-full items-center gap-3.5 text-left">
          {image}
          <span className="flex min-w-0 flex-1 flex-col">
            {brandLine}
            <span className="truncate font-semibold">{p.name}</span>
            <span className="inline-flex items-center gap-1 text-sm text-foreground/60">
              <Store className="h-3.5 w-3.5" aria-hidden="true" /> {t("outfit.notOnline")}
            </span>
          </span>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-background">
            <ChevronDown className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} aria-label={t("outfit.notOnlineMore")} />
          </span>
        </button>
        {open && p.description && <p className="mt-2.5 whitespace-pre-line rounded-xl bg-background px-3 py-2.5 text-[14px] leading-relaxed">{p.description}</p>}
      </div>
    );
  }

  return (
    <a
      href={`/go/${p.id}`}
      target="_blank"
      rel="noopener noreferrer nofollow sponsored"
      className="fade-up group flex items-center gap-3.5 rounded-2xl bg-surface p-2.5 pr-3 transition-all hover:-translate-y-0.5 hover:shadow-[var(--shadow-card-hover)]"
      style={style}
    >
      {image}
      <span className="flex min-w-0 flex-1 flex-col">
        {brandLine}
        <span className="truncate font-semibold">{p.name}</span>
        <span className="text-sm">
          {out ? (
            <span className="inline-flex items-center gap-1 font-bold text-destructive">
              <PackageX className="h-3.5 w-3.5" aria-hidden="true" /> {t("outfit.outOfStock")}
            </span>
          ) : (
            p.price && <span className="font-bold text-primary">{p.price}</span>
          )}
          {hostOf(p.affiliate_link) && <span className="text-foreground/55"> · {hostOf(p.affiliate_link)}</span>}
        </span>
      </span>
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ink text-surface transition-colors group-hover:bg-primary">
        <ArrowUpRight className="h-4 w-4" aria-label={t("outfit.view")} />
      </span>
    </a>
  );
}
