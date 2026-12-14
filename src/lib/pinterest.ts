/**
 * Pinterest : lien « Enregistrer » et description d'épingle.
 * Même méthode que les sites mode (Zara, ASOS, blogs) : un lien vers pin/create/button,
 * sans charger le script de Pinterest (plus rapide, et aucun traceur ajouté au site).
 */

type PinPost = { title: string; creator_username: string; styles?: string[]; tags?: string[] };
type PinPiece = { name?: string | null; brand?: string | null };

/** Adresse qui ouvre la fenêtre « Créer une épingle » de Pinterest, déjà remplie. */
export function pinterestSaveUrl({ url, media, description }: { url: string; media?: string | null; description: string }) {
  const e = encodeURIComponent;
  return `https://www.pinterest.com/pin/create/button/?url=${e(url)}&description=${e(description)}${media ? `&media=${e(media)}` : ""}`;
}

/**
 * Description de l'épingle (500 caractères max chez Pinterest) : ce que les gens tapent
 * dans la recherche Pinterest (« tenue », « look », style, marques), puis quelques hashtags.
 */
export function pinDescription(post: PinPost, pieces: PinPiece[], brand: string) {
  const names = pieces.map((p) => p.name?.trim()).filter(Boolean).slice(0, 4).join(", ");
  const brands = [...new Set(pieces.map((p) => p.brand?.trim()).filter(Boolean))].slice(0, 4).join(", ");
  const styles = (post.styles ?? []).map((s) => s.replace(/-/g, " "));
  const n = pieces.length;
  const head =
    `Tenue « ${post.title} » de @${post.creator_username}` +
    (styles.length ? ` · look ${styles.join(" / ")}` : "") +
    (n ? ` · ${n} pièce${n > 1 ? "s" : ""} avec le lien pour les acheter` : "") +
    (names ? ` : ${names}` : "") +
    (brands ? ` (${brands})` : "") +
    `. Retrouve tout sur ${brand}.`;
  const tags = [
    ...(post.styles ?? []).map((s) => s.replace(/-/g, "")),
    ...(post.tags ?? []),
    "outfit",
    "ootd",
    "tenue",
  ];
  const hashtags = [...new Set(tags.map((t) => t.toLowerCase().replace(/[^a-z0-9àâçéèêëîïôûùüÿœ]/g, "")).filter(Boolean))]
    .slice(0, 6)
    .map((t) => `#${t}`)
    .join(" ");
  const full = `${head} ${hashtags}`.trim();
  return full.length > 500 ? `${full.slice(0, 497)}…` : full;
}
