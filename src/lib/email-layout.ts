// Mise en page commune des e-mails envoyés par le site (alerte de nouvelle connexion) :
// mêmes couleurs, même police de titre et même bouton arrondi que le site.
// Les e-mails du compte (inscription, mot de passe oublié) utilisent la même mise en page,
// copiée dans les modèles de Supabase (voir guide-emails-hurry-fashion).
import { BRAND_NAME, SITE_URL, CONTACT_EMAIL } from "@/lib/site";

const COLORS = { page: "#e0caae", card: "#f2eadd", border: "#c8ab90", ink: "#1f0f09", brand: "#ac312c", muted: "#6e5043" };

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);
}

export function emailHtml(o: { lang: "fr" | "en"; title: string; lines: string[]; button: string; url: string; note: string; preheader: string }): string {
  const c = COLORS;
  const body = o.lines.map(escapeHtml).join("<br>");
  return `<!DOCTYPE html>
<html lang="${o.lang}">
<head><meta charset="utf-8"><style>:root{color-scheme:light only;supported-color-schemes:light only;}</style><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"></head>
<body bgcolor="${c.page}" style="margin:0;padding:0;background-color:${c.page};background-image:linear-gradient(${c.page},${c.page});">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${escapeHtml(o.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="${c.page}" style="background-color:${c.page};background-image:linear-gradient(${c.page},${c.page});"><tr><td align="center" style="padding:28px 14px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;">
<tr><td align="center" style="padding:0 0 18px;"><img src="${SITE_URL}/logo-sm.png" width="150" alt="${escapeHtml(BRAND_NAME)}" style="display:block;border:0;height:auto;"></td></tr>
<tr><td bgcolor="${c.card}" style="background-color:${c.card};background-image:linear-gradient(${c.card},${c.card});border:1px solid ${c.border};border-radius:20px;padding:32px 28px;">
<h1 style="margin:0 0 12px;font-family:Fraunces,Georgia,'Times New Roman',serif;font-size:28px;line-height:1.2;font-weight:900;color:${c.ink};">${escapeHtml(o.title)}</h1>
<p style="margin:0 0 24px;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.6;color:${c.ink};">${body}</p>
<table role="presentation" cellpadding="0" cellspacing="0"><tr><td bgcolor="${c.brand}" style="background-color:${c.brand};background-image:linear-gradient(${c.brand},${c.brand});border-radius:999px;"><a href="${escapeHtml(o.url)}" style="display:inline-block;padding:14px 28px;font-family:Arial,Helvetica,sans-serif;font-size:16px;font-weight:700;color:#ffffff !important;text-decoration:none;">${escapeHtml(o.button)}</a></td></tr></table>
<p style="margin:24px 0 0;font-family:Arial,Helvetica,sans-serif;font-size:13px;line-height:1.5;color:${c.muted};">${escapeHtml(o.note)}</p>
</td></tr>
<tr><td align="center" style="padding:18px 8px 0;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.5;color:${c.muted};">${escapeHtml(BRAND_NAME)} · ${escapeHtml(CONTACT_EMAIL)}</td></tr>
</table></td></tr></table>
</body></html>`;
}
