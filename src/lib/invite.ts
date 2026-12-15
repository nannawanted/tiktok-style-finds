/**
 * Lien d'invitation des créateurs : hurryfashion.com/…?invite=pseudo
 * Comme le parrainage de Vinted ou d'Airbnb : le pseudo du parrain est gardé 30 jours sur
 * l'appareil, puis envoyé avec l'inscription. Le serveur revérifie tout (parrain existant,
 * non bloqué, pas soi-même) : ce qui est gardé ici n'est qu'une indication.
 */
import { USERNAME_PATTERN } from "./username-rules";

const KEY = "hf.invite";
const DAYS = 30;

export function inviteLink(username: string) {
  return `https://www.hurryfashion.com/rejoindre?invite=${encodeURIComponent(username)}`;
}

/** À appeler à l'arrivée sur le site : garde le pseudo du lien d'invitation s'il y en a un. */
export function captureInvite() {
  try {
    const raw = new URLSearchParams(window.location.search).get("invite");
    const name = raw?.trim().toLowerCase().replace(/^@/, "") ?? "";
    if (name && USERNAME_PATTERN.test(name)) localStorage.setItem(KEY, JSON.stringify({ name, at: Date.now() }));
  } catch {
    /* stockage indisponible */
  }
}

/** Pseudo du parrain gardé (moins de 30 jours), sinon null. */
export function storedInvite(): string | null {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "null") as { name?: string; at?: number } | null;
    if (!v?.name || !v.at || Date.now() - v.at > DAYS * 864e5 || !USERNAME_PATTERN.test(v.name)) return null;
    return v.name;
  } catch {
    return null;
  }
}

export function clearInvite() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* rien */
  }
}
