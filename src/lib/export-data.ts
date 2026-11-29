import { supabase } from "@/integrations/supabase/client";
import type { TKey } from "@/lib/i18n";
import { makeZip } from "@/lib/zip";

import { BRAND_NAME } from "@/lib/site";
type T = (key: TKey) => string;
type Json = Record<string, unknown>;

const esc = (v: unknown) =>
  String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const safeUrl = (v: unknown) => (typeof v === "string" && /^https?:\/\//i.test(v) ? esc(v) : "");

/** Page lisible des données, à ouvrir dans un navigateur (comme l'export HTML d'Instagram). */
function readablePage(d: Json, t: T, lang: string): string {
  const locale = lang === "en" ? "en-GB" : "fr-BE";
  const fmt = (v: unknown) => (v ? new Date(String(v)).toLocaleString(locale, { dateStyle: "long", timeStyle: "short" }) : "—");
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const account = (d.account ?? {}) as Json;
  const p = (d.profile ?? {}) as Json;
  const posts = (d.posts ?? []) as Json[];
  const likes = (d.likes ?? []) as Json[];
  const followers = (d.followers ?? []) as Json[];
  const following = (d.following ?? []) as Json[];
  const collections = (d.collections ?? []) as Json[];
  const reports = (d.reports_made ?? []) as Json[];
  const notifications = (d.notifications ?? []) as Json[];
  const list = (arr: unknown) => (Array.isArray(arr) && arr.length ? arr.map(esc).join(", ") : "—");
  const row = (label: string, value: string) => `<tr><th>${esc(label)}</th><td>${value}</td></tr>`;
  const lookLink = (id: unknown) => `<a href="${esc(origin)}/post/${esc(id)}">${esc(t("export.openLook"))} · ${esc(String(id ?? "").slice(0, 8))}</a>`;
  const section = (title: string, count: number | null, body: string) =>
    `<section><h2>${esc(title)}${count === null ? "" : ` <span class="n">${count}</span>`}</h2>${body}</section>`;
  const empty = `<p class="muted">${esc(t("export.none"))}</p>`;

  const looks = posts.length
    ? posts
        .map((post) => {
          const products = ((post.products ?? []) as Json[])
            .map(
              (pr) =>
                `<li>${pr.image_url ? `<img src="${safeUrl(pr.image_url)}" alt="">` : ""}<div><strong>${esc(pr.name)}</strong><br><span class="muted">${esc(pr.brand)}${pr.price ? ` · ${esc(pr.price)}` : ""}</span>${safeUrl(pr.affiliate_link) ? `<br><a href="${safeUrl(pr.affiliate_link)}">${esc(t("export.shopLink"))}</a>` : ""}</div></li>`,
            )
            .join("");
          return `<article class="look">${post.cover_image ? `<img class="cover" src="${safeUrl(post.cover_image)}" alt="">` : ""}<div><h3>${esc(post.title)}</h3><p class="muted">${esc(fmt(post.created_at))} · ${esc(post.views ?? 0)} ${esc(t("export.views"))}${post.hidden_at ? ` · ${esc(t("export.hidden"))}` : ""}</p><p>${lookLink(post.id)}</p>${products ? `<ul class="pieces">${products}</ul>` : ""}</div></article>`;
        })
        .join("")
    : empty;

  const datedList = (arr: Json[], dateKey: string, idKey: string, link: boolean) =>
    arr.length
      ? `<ul class="plain">${arr.map((x) => `<li><span class="muted">${esc(fmt(x[dateKey]))}</span> — ${link ? lookLink(x[idKey]) : `<code>${esc(x[idKey])}</code>`}</li>`).join("")}</ul>`
      : empty;

  return `<!doctype html>
<html lang="${esc(lang)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(t("export.title"))} — ${BRAND_NAME}</title>
<style>
:root{--bg:#e3d0b5;--card:#f6efe4;--ink:#1d120c;--muted:#6b5240;--brand:#c0392b}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.5 system-ui,-apple-system,Segoe UI,Roboto,sans-serif}
main{max-width:820px;margin:0 auto;padding:24px 16px 48px}h1{font-size:28px;margin:0 0 4px}h2{font-size:19px;margin:0 0 12px}h3{margin:0 0 4px;font-size:17px}
section{background:var(--card);border-radius:18px;padding:18px;margin-top:16px}.muted{color:var(--muted)}.n{background:var(--ink);color:#fff;border-radius:99px;padding:1px 9px;font-size:13px;vertical-align:middle}
table{width:100%;border-collapse:collapse}th{text-align:left;color:var(--muted);font-weight:600;width:38%;padding:6px 8px 6px 0;vertical-align:top}td{padding:6px 0;word-break:break-word}
a{color:var(--brand);word-break:break-all}.avatar{width:72px;height:72px;border-radius:50%;object-fit:cover;float:right;margin-left:12px}
.look{display:flex;gap:14px;padding:12px 0;border-top:1px solid #0001}.look:first-of-type{border-top:0}.cover{width:110px;height:150px;object-fit:cover;border-radius:12px;flex-shrink:0}
.pieces{list-style:none;padding:0;margin:8px 0 0}.pieces li{display:flex;gap:10px;align-items:center;margin-top:8px}.pieces img{width:44px;height:44px;object-fit:cover;border-radius:8px}
.plain{padding-left:18px;margin:0}code{font-size:12px}.note{font-size:13px}
@media (max-width:520px){.look{flex-direction:column}.cover{width:100%;height:auto;aspect-ratio:3/4}}
</style></head><body><main>
<h1>${esc(t("export.title"))}</h1>
<p class="muted">${esc(t("export.exportedAt"))} ${esc(fmt(d.exported_at))}</p>
<p class="note muted">${esc(t("export.intro"))}</p>
${section(
  t("export.profile"),
  null,
  `${p.profile_image ? `<img class="avatar" src="${safeUrl(p.profile_image)}" alt="">` : ""}<table>
${row(t("export.username"), `@${esc(p.username)}`)}
${row(t("export.email"), esc(account.email))}
${row(t("export.bio"), esc(p.bio) || "—")}
${row(t("export.styles"), list(p.styles))}
${row(t("export.interests"), list(p.interests))}
${row("TikTok", safeUrl(p.tiktok_url) ? `<a href="${safeUrl(p.tiktok_url)}">${safeUrl(p.tiktok_url)}</a>` : "—")}
${row("Instagram", safeUrl(p.instagram_url) ? `<a href="${safeUrl(p.instagram_url)}">${safeUrl(p.instagram_url)}</a>` : "—")}
${row(t("export.birthDate"), esc(p.birth_date) || "—")}
${row(t("export.createdAt"), esc(fmt(account.created_at)))}
${row(t("export.lastIp"), esc(p.last_known_ip) || "—")}
${row(t("export.terms"), p.terms_accepted_at ? `${esc(p.terms_version)} · ${esc(fmt(p.terms_accepted_at))}` : "—")}
</table>`,
)}
${section(t("export.looks"), posts.length, looks)}
${section(t("export.likes"), likes.length, datedList(likes, "at", "post_id", true))}
${section(t("export.collections"), collections.length, collections.length ? collections.map((c) => `<h3>${esc(c.name)}</h3><ul class="plain">${((c.items ?? []) as unknown[]).map((id) => `<li>${lookLink(id)}</li>`).join("") || `<li class="muted">${esc(t("export.none"))}</li>`}</ul>`).join("") : empty)}
${section(t("export.followers"), followers.length, datedList(followers, "since", "follower_id", false))}
${section(t("export.following"), following.length, datedList(following, "since", "creator_id", false))}
${section(t("export.reports"), reports.length, reports.length ? `<pre>${esc(JSON.stringify(reports, null, 2))}</pre>` : empty)}
${section(t("export.notifications"), notifications.length, notifications.length ? `<pre>${esc(JSON.stringify(notifications, null, 2))}</pre>` : empty)}
<p class="note muted">${esc(t("export.jsonNote"))}</p>
</main></body></html>`;
}

/**
 * RGPD (droit d'accès et à la portabilité) : télécharge un .zip avec une page lisible (HTML)
 * et toutes les données brutes (JSON), comme l'export d'Instagram.
 */
export async function downloadMyData(t: T, lang: string): Promise<boolean> {
  const { data, error } = await supabase.rpc("export_my_data" as never);
  if (error || !data) return false;
  const day = new Date().toISOString().slice(0, 10);
  const blob = makeZip([
    { name: "mes-donnees.html", content: readablePage(data as Json, t, lang) },
    { name: "mes-donnees.json", content: JSON.stringify(data, null, 2) },
  ]);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `wantedfashion-mes-donnees-${day}.zip`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return true;
}
