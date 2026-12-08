import { recordLogin } from "@/lib/record-login";

const DEVICE_KEY = "wf_device_id";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Identifiant aléatoire de cet appareil, gardé dans le navigateur. Null si le stockage est indisponible (navigation privée). */
function getDeviceId(): string | null {
  try {
    let id = localStorage.getItem(DEVICE_KEY);
    if (!id || !UUID.test(id)) {
      id = crypto.randomUUID();
      localStorage.setItem(DEVICE_KEY, id);
    }
    return id;
  } catch {
    return null;
  }
}

/** Langue de la personne : celle choisie sur le site, sinon celle du navigateur (comme le fait le site pour s'afficher). */
function getLang(): "fr" | "en" {
  try {
    const stored = localStorage.getItem("wf-lang");
    if (stored === "fr" || stored === "en") return stored;
  } catch {
    /* on regarde le navigateur */
  }
  return typeof navigator !== "undefined" && navigator.language?.toLowerCase().startsWith("en") ? "en" : "fr";
}

/** Signale cet appareil au serveur, une fois par session de navigation. Sans identifiant d'appareil : aucune alerte (pas de fausse alerte). */
export async function reportLogin(userId: string, accessToken: string) {
  if (typeof window === "undefined") return;
  const deviceId = getDeviceId();
  if (!deviceId) return;
  const flag = `wf_login_reported:${userId}`;
  try {
    if (sessionStorage.getItem(flag)) return;
    sessionStorage.setItem(flag, "1");
  } catch {
    /* on continue : le serveur ne crée jamais deux fois le même appareil */
  }
  try {
    await recordLogin({ data: { accessToken, deviceId, lang: getLang() } });
  } catch {
    try {
      sessionStorage.removeItem(flag);
    } catch {
      /* rien */
    }
  }
}
