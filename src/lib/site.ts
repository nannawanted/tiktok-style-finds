// ─── NOM DU SITE ────────────────────────────────────────────────────────────
// Le nom n'est écrit qu'ici : tout le site (textes, pages légales, e-mails, partages) l'utilise.
// Pour renommer le site, changer ces deux lignes (+ SITE_URL le jour du nom de domaine).
// À faire en plus le jour du renommage : logo / images (public/), fonctions e-mail (supabase/functions).
export const BRAND_NAME = "Hurry Fashion"; // toujours écrit avec majuscules et espace
export const BRAND_COMPACT = "Hurry Fashion"; // même valeur (gardé car utilisé partout dans les textes)

// Adresse publique du site, utilisée pour les liens absolus (aperçus de liens,
// plan du site pour Google). À changer le jour où un vrai nom de domaine est acheté.
export const SITE_URL = "https://wantedfashion.vercel.app";
export const CONTACT_EMAIL = "hurrryfashion@gmail.com";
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
