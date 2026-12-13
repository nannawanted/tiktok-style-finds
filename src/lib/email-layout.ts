// Mise en page commune des e-mails envoyés par le site (alerte de nouvelle connexion).
// Style des grandes plateformes (Instagram, Pinterest) : fond blanc, texte noir, logo et
// bouton aux couleurs de la marque. En mode sombre, Gmail et Apple Mail l'inversent
// proprement (fond sombre, texte clair), au lieu de transformer un fond beige en marron.
// Les e-mails du compte (inscription, mot de passe oublié) utilisent la même mise en page,
// copiée dans les modèles de Supabase.
import { BRAND_NAME, SITE_URL, CONTACT_EMAIL } from "@/lib/site";

const COLORS = { page: "#ffffff", ink: "#1a1a1a", brand: "#ac312c", muted: "#737373", line: "#e5e5e5" };

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);
}

export function emailHtml(o: { lang: "fr" | "en"; title: string; lines: string[]; button: string; url: string; note: string; preheader: string }): string {
  const c = COLORS;
  const body = o.lines.map(escapeHtml).join("<br>");
  return `<!DOCTYPE html>
<html lang="${o.lang}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark"></head>
<body style="margin:0;padding:0;background-color:${c.page};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${escapeHtml(o.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:${c.page};"><tr><td align="center" style="padding:32px 20px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;">
<tr><td align="left" style="padding:0 0 28px;"><img src="${SITE_URL}/logo-email.png" width="124" alt="${escapeHtml(BRAND_NAME)}" style="display:block;border:0;height:auto;"></td></tr>
<tr><td style="padding:0;">
<h1 style="margin:0 0 14px;font-family:Arial,Helvetica,sans-serif;font-size:24px;line-height:1.3;font-weight:700;color:${c.ink};">${escapeHtml(o.title)}</h1>
<p style="margin:0 0 26px;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.6;color:${c.ink};">${body}</p>
<table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="background-color:${c.brand};border-radius:8px;"><a href="${escapeHtml(o.url)}" style="display:inline-block;padding:13px 26px;font-family:Arial,Helvetica,sans-serif;font-size:16px;font-weight:700;color:#ffffff;text-decoration:none;">${escapeHtml(o.button)}</a></td></tr></table>
<p style="margin:26px 0 0;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.5;color:${c.muted};">${escapeHtml(o.note)}</p>
</td></tr>
<tr><td style="padding:32px 0 0;"><div style="border-top:1px solid ${c.line};padding-top:16px;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.5;color:${c.muted};">${escapeHtml(BRAND_NAME)} · ${escapeHtml(CONTACT_EMAIL)}</div></td></tr>
</table></td></tr></table>
</body></html>`;
}
