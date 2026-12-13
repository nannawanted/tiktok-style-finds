import type { TKey } from "./i18n";

// Liste fermée des styles : seulement des styles connus de tout le monde, pour faire pro
// (comme les grandes plateformes, pas d'esthétiques de niche). La fonction SQL
// public.is_valid_style_list en accepte davantage (anciennes valeurs) : c'est sans risque,
// le site ne propose et n'affiche que ceux-ci.
export const STYLE_KEYS = [
  "streetwear",
  "casual",
  "chic",
  "old-money",
  "minimal",
  "y2k",
  "vintage",
  "sport",
] as const;

export type StyleKey = (typeof STYLE_KEYS)[number];

export const MAX_STYLES = 5;

export function isStyleKey(v: unknown): v is StyleKey {
  return typeof v === "string" && (STYLE_KEYS as readonly string[]).includes(v);
}

export function styleLabelKey(s: StyleKey): TKey {
  return `styles.${s}` as TKey;
}

/** Garde uniquement les styles connus, sans doublon, 5 maximum. */
export function cleanStyles(list: readonly unknown[] | null | undefined): StyleKey[] {
  const out: StyleKey[] = [];
  for (const v of list ?? []) {
    if (isStyleKey(v) && !out.includes(v)) out.push(v);
    if (out.length >= MAX_STYLES) break;
  }
  return out;
}
