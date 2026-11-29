import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";
import { initServerSentry, captureServerError } from "./lib/sentry-server";

initServerSentry();

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!body.includes('"unhandled":true') || !body.includes('"message":"HTTPError"')) {
    return response;
  }

  const swallowedError = consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`);
  await captureServerError(swallowedError, { boundary: "ssr_swallowed_by_h3" });
  console.error(swallowedError);
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

// En-têtes de sécurité sur chaque page.
const SECURITY_HEADERS: Record<string, string> = {
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
};

// Anti-« clickjacking » : en production, aucun site ne peut afficher le nôtre dans un cadre
// (n'importe qui peut créer une appli *.lovable.app, donc on ne les autorise pas sur le vrai site).
// Seul l'aperçu de l'éditeur Lovable, qui tourne sur ses propres adresses, garde le droit de cadre.
const LOVABLE_PREVIEW_HOST = /(^|\.)(lovableproject\.com|lovable\.app|lovable\.dev)$/i;
const CSP_PRODUCTION = "frame-ancestors 'none'; base-uri 'self'; object-src 'none'";
const CSP_LOVABLE_PREVIEW =
  "frame-ancestors 'self' https://lovable.dev https://*.lovable.dev; base-uri 'self'; object-src 'none'";

function withSecurityHeaders(response: Response, request?: Request): Response {
  const headers = new Headers(response.headers);
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) if (!headers.has(k)) headers.set(k, v);
  let host = "";
  try {
    host = request ? new URL(request.url).hostname : "";
  } catch {
    host = "";
  }
  const isLovablePreview = LOVABLE_PREVIEW_HOST.test(host);
  if (!headers.has("Content-Security-Policy")) headers.set("Content-Security-Policy", isLovablePreview ? CSP_LOVABLE_PREVIEW : CSP_PRODUCTION);
  if (!isLovablePreview && !headers.has("X-Frame-Options")) headers.set("X-Frame-Options", "DENY");
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

// Un fichier /assets/… qui arrive jusqu'ici n'existe pas (les vrais sont servis directement par Vercel).
// Ça arrive pendant un déploiement : la nouvelle page demande un fichier pas encore disponible partout.
// On répond « introuvable » SANS mise en cache, sinon le navigateur garderait l'erreur
// (et un site sans style) pendant un an à cause de la règle « immutable » des fichiers /assets/.
function missingAsset(request: Request): Response | null {
  let path = "";
  try {
    path = new URL(request.url).pathname;
  } catch {
    return null;
  }
  if (!path.startsWith("/assets/")) return null;
  return new Response("Not found", {
    status: 404,
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "no-store, max-age=0",
      "cdn-cache-control": "no-store",
      "vercel-cdn-cache-control": "no-store",
    },
  });
}

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    const notFoundAsset = missingAsset(request);
    if (notFoundAsset) return notFoundAsset;
    try {
      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      return withSecurityHeaders(await normalizeCatastrophicSsrResponse(response), request);
    } catch (error) {
      await captureServerError(error, { boundary: "server_fetch_catch" });
      console.error(error);
      return withSecurityHeaders(
        new Response(renderErrorPage(), {
          status: 500,
          headers: { "content-type": "text/html; charset=utf-8" },
        }),
        request,
      );
    }
  },
};
