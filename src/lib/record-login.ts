import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { BRAND_NAME, SITE_URL } from "@/lib/site";
import { emailHtml } from "@/lib/email-layout";

// Alerte « nouvelle connexion » (comme Instagram, Google ou Pinterest) :
// - le navigateur envoie son access token + un identifiant d'appareil aléatoire (gardé dans le navigateur) ;
// - le serveur n'enregistre qu'une empreinte de cet identifiant, un nom lisible (« Safari · iPhone »)
//   et la ville / le pays approximatifs fournis par l'hébergeur. Jamais l'adresse IP.
// - le premier appareil d'un compte est enregistré sans alerte ; chaque appareil suivant déclenche une alerte
//   par e-mail, envoyée dès que le fournisseur d'e-mails est configuré (voir mailer.server.ts).

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Nom lisible, sans langue : « Safari · iPhone ». */
export function describeDevice(ua: string): string {
  const u = ua || "";
  const os = /iPhone/.test(u)
    ? "iPhone"
    : /iPad/.test(u)
      ? "iPad"
      : /Android/.test(u)
        ? "Android"
        : /Windows/.test(u)
          ? "Windows"
          : /Mac OS X|Macintosh/.test(u)
            ? "Mac"
            : /CrOS/.test(u)
              ? "Chromebook"
              : /Linux/.test(u)
                ? "Linux"
                : "";
  const inApp = /Instagram|FBAN|FBAV|TikTok|musical_ly|Snapchat/.test(u);
  const browser = inApp
    ? "In-app"
    : /Edg\//.test(u)
      ? "Edge"
      : /OPR\/|Opera/.test(u)
        ? "Opera"
        : /Firefox\/|FxiOS/.test(u)
          ? "Firefox"
          : /SamsungBrowser/.test(u)
            ? "Samsung Internet"
            : /Chrome\/|CriOS/.test(u)
              ? "Chrome"
              : /Safari\//.test(u)
                ? "Safari"
                : "Navigateur";
  return os ? `${browser} · ${os}` : browser;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);

function cleanCity(raw: string | null): string | null {
  if (!raw) return null;
  let v = raw;
  try {
    v = decodeURIComponent(raw);
  } catch {
    /* garde la valeur brute */
  }
  v = v.replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, 80);
  return v || null;
}

/** E-mail d'alerte « nouvelle connexion », dans la langue de la personne (n'est envoyé que si un fournisseur d'e-mails est configuré, voir mailer.server.ts). */
async function sendLoginAlertEmail(to: string | undefined, d: { label: string; city: string | null; country: string | null }, lang: "fr" | "en"): Promise<string> {
  if (!to) return "failed_other";
  const { sendMail, mailerConfigured } = await import("@/lib/mailer.server");
  if (!mailerConfigured()) return "not_configured";
  const en = lang === "en";
  const when = new Intl.DateTimeFormat(en ? "en-GB" : "fr-BE", { dateStyle: "long", timeStyle: "short", timeZone: "Europe/Brussels" }).format(new Date());
  let place = "";
  if (d.city || d.country) {
    let countryName = d.country ?? "";
    try {
      if (d.country) countryName = new Intl.DisplayNames([lang], { type: "region" }).of(d.country) ?? d.country;
    } catch {
      /* code pays brut */
    }
    place = [d.city, countryName].filter(Boolean).join(", ");
  }
  const link = `${SITE_URL}/dashboard/settings#securite`;
  const T = en
    ? {
        subject: `New sign-in to your ${BRAND_NAME} account`,
        device: "Device",
        location: "Approximate location",
        date: "Date",
        itWasMe: "Was it you? You don't need to do anything.",
        notMeText: "Wasn't you? Change your password right away:",
        button: "It wasn't me",
      }
    : {
        subject: `Nouvelle connexion à ton compte ${BRAND_NAME}`,
        device: "Appareil",
        location: "Lieu approximatif",
        date: "Date",
        itWasMe: "C'était toi ? Tu n'as rien à faire.",
        notMeText: "Ce n'était pas toi ? Change ton mot de passe tout de suite :",
        button: "Ce n'était pas moi",
      };
  const lines = [`${T.device} : ${d.label}`, ...(place ? [`${T.location} : ${place}`] : []), `${T.date} : ${when}`];
  const text = `${T.subject}\n\n${lines.join("\n")}\n\n${T.itWasMe}\n${T.notMeText} ${link}`;
  const html = emailHtml({
    lang,
    title: T.subject,
    lines: [...lines, "", T.itWasMe],
    button: T.button,
    url: link,
    note: T.notMeText,
    preheader: `${d.label}${place ? ` · ${place}` : ""}`,
  });
  return await sendMail({ to, subject: T.subject, html, text });
}

export const recordLogin = createServerFn({ method: "POST" })
  .inputValidator((data: { accessToken: string; deviceId: string; lang?: string }) => data)
  .handler(async ({ data }) => {
    if (!UUID.test(data.deviceId)) return { ok: false, isNew: false };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Le client envoie son propre access token (jamais un identifiant brut) : on ne fait confiance qu'à lui.
    const { data: userData, error } = await supabaseAdmin.auth.getUser(data.accessToken);
    const user = userData?.user;
    if (error || !user) return { ok: false, isNew: false };

    const request = getRequest();
    const label = describeDevice(request?.headers.get("user-agent") ?? "");
    const city = cleanCity(request?.headers.get("x-vercel-ip-city") ?? null);
    const countryRaw = (request?.headers.get("x-vercel-ip-country") ?? "").toUpperCase();
    const country = /^[A-Z]{2}$/.test(countryRaw) ? countryRaw : null;

    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${user.id}:${data.deviceId}`));
    const hash = Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");

    const table = "login_devices" as never;
    const { data: existing } = await supabaseAdmin.from(table).select("id").eq("user_id", user.id).eq("device_hash", hash).maybeSingle();
    if (existing) {
      await supabaseAdmin
        .from(table)
        .update({ last_seen_at: new Date().toISOString() } as never)
        .eq("user_id", user.id)
        .eq("device_hash", hash);
      return { ok: true, isNew: false };
    }

    // Appareils déjà enregistrés (au plus 30 gardés par compte)
    type Row = { id: string; label: string; country: string | null; alerted: boolean; first_seen_at: string; last_seen_at: string };
    const { data: rows } = await supabaseAdmin.from(table).select("id, label, country, alerted, first_seen_at, last_seen_at").eq("user_id", user.id);
    const list = (rows ?? []) as unknown as Row[];
    const now = Date.now();
    // Même navigateur et même pays vus ces 90 derniers jours : le stockage du navigateur a juste été vidé (Safari le fait
    // après quelques jours sans visite) → pas de fausse alerte
    const known = list.some((r) => r.label === label && (r.country ?? "") === (country ?? "") && now - new Date(r.last_seen_at).getTime() < 90 * 86_400_000);
    // Au plus 3 alertes par heure : un accès volé ne peut pas inonder la personne d'alertes
    const recentAlerts = list.filter((r) => r.alerted && now - new Date(r.first_seen_at).getTime() < 3_600_000).length;
    // le tout premier appareil d'un compte ne déclenche pas d'alerte
    const alerted = list.length > 0 && !known && recentAlerts < 3;
    const { error: insErr } = await supabaseAdmin.from(table).insert({ user_id: user.id, device_hash: hash, label, city, country, alerted } as never);
    if (insErr) return { ok: insErr.code === "23505", isNew: false }; // 23505 : deux requêtes en même temps, l'appareil existe déjà

    // Nettoyage : on garde les 30 appareils les plus récents
    if (list.length >= 30) {
      const oldest = [...list].sort((a, b) => new Date(a.last_seen_at).getTime() - new Date(b.last_seen_at).getTime()).slice(0, list.length + 1 - 30);
      await supabaseAdmin.from(table).delete().in("id", oldest.map((r) => r.id));
    }

    if (alerted) {
      let status = "failed_other";
      try {
        status = await sendLoginAlertEmail(user.email, { label, city, country }, data.lang === "en" ? "en" : "fr");
      } catch {
        /* on garde « failed_other » */
      }
      // On note ce qui s'est passé (jamais de détail technique) : sans ça, un e-mail qui ne part pas reste invisible
      await supabaseAdmin.from(table).update({ alert_email: status } as never).eq("user_id", user.id).eq("device_hash", hash);
    }
    return { ok: true, isNew: true };
  });
