// ─── NOM DU SITE ────────────────────────────────────────────────────────────
// Le nom n'est écrit qu'ici : tout le site (textes, pages légales, e-mails, partages) l'utilise.
// Pour renommer le site, changer ces deux lignes (+ SITE_URL le jour du nom de domaine).
// À faire en plus le jour du renommage : logo / images (public/), fonctions e-mail (supabase/functions).
export const BRAND_NAME = "Hurry Fashion"; // toujours écrit avec majuscules et espace
export const BRAND_COMPACT = "Hurry Fashion"; // même valeur (gardé car utilisé partout dans les textes)

// Adresse publique du site, utilisée pour les liens absolus (aperçus de liens,
// plan du site pour Google). À changer le jour où un vrai nom de domaine est acheté.
export const SITE_URL = "https://www.hurryfashion.com";
export const CONTACT_EMAIL = "contact@hurryfashion.com";
// Comptes officiels du site (même pseudo partout) : utilisés par les icônes du pied de page.
export const SOCIAL_HANDLE = "hurrryfashion";
export const SOCIAL_LINKS = {
  instagram: `https://www.instagram.com/${SOCIAL_HANDLE}`,
  tiktok: `https://www.tiktok.com/@${SOCIAL_HANDLE}`,
  x: `https://x.com/${SOCIAL_HANDLE}`,
} as const;
export const SITE_NAME = BRAND_COMPACT;
export const DEFAULT_OG_IMAGE = `${SITE_URL}/og-default.png`;

export function absoluteUrl(path: string) {
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

export function profilePath(username: string) {
  return `/@${username}`;
}

export function outfitPath(id: string) {
  return `/post/${id}`;
}

/** Coupe un texte proprement pour une meta description (≈155 caractères). */
export function clip(text: string, max = 155) {
  const t = text.replace(/\s+/g, " ").trim();
  return t.length <= max ? t : `${t.slice(0, max - 1).replace(/\s+\S*$/, "")}…`;
}

/**
 * Données structurées du site (schema.org), placées sur la page d'accueil.
 * Elles aident Google à reconnaître la marque (même mal écrite : alternateName),
 * à afficher son logo et ses réseaux, et à proposer la recherche du site.
 */
export const SITE_JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: `${SITE_URL}/`,
      name: BRAND_NAME,
      alternateName: ["HurryFashion", "Hurry", "Hurrry Fashion", "hurryfashion.com", "Wanted Fashion"],
      inLanguage: ["fr", "en"],
      publisher: { "@id": `${SITE_URL}/#organization` },
      potentialAction: {
        "@type": "SearchAction",
        target: { "@type": "EntryPoint", urlTemplate: `${SITE_URL}/explorer?q={search_term_string}` },
        "query-input": "required name=search_term_string",
      },
    },
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: BRAND_NAME,
      alternateName: ["HurryFashion", "Hurrry Fashion"],
      url: `${SITE_URL}/`,
      logo: `${SITE_URL}/logo.png`,
      email: CONTACT_EMAIL,
      sameAs: [SOCIAL_LINKS.instagram, SOCIAL_LINKS.tiktok, SOCIAL_LINKS.x],
    },
  ],
};
