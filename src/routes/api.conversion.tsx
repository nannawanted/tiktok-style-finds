import { createFileRoute } from "@tanstack/react-router";
import { AFFILIATE_ENABLED } from "@/lib/features";
import { recordConversion } from "@/lib/record-conversion";

// Endpoint public appelé par le script "pixel" installé par la marque sur sa
// page de confirmation de commande (fetch() avec credentials: "include" pour que
// le cookie de tracking wf_aff soit transmis), ou directement par le serveur de
// la marque (serveur-à-serveur). Route serveur pure : jamais exécutée dans le navigateur.

function corsHeaders(request: Request): Record<string, string> {
  const origin = request.headers.get("origin");
  return {
    "Access-Control-Allow-Origin": origin ?? "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Credentials": "true",
    Vary: "Origin",
  };
}

function json(request: Request, body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", ...corsHeaders(request) },
  });
}

async function handlePost(request: Request): Promise<Response> {
  // Affiliation en pause : aucune vente n'est enregistrée
  if (!AFFILIATE_ENABLED) return json(request, { error: "affiliate_paused" }, 503);

  let body: { brand_id?: string; secret?: string; amount?: number; order_reference?: string; click_ref?: string };
  try {
    body = await request.json();
  } catch {
    return json(request, { error: "invalid_json" }, 400);
  }

  if (!body.brand_id || !body.secret || !body.amount) return json(request, { error: "missing_fields" }, 400);

  const result = await recordConversion({
    data: {
      brand_id: body.brand_id,
      secret: body.secret,
      amount: body.amount,
      order_reference: body.order_reference,
      click_ref: body.click_ref,
    },
  });
  return json(request, result, result.ok ? 200 : 400);
}

export const Route = createFileRoute("/api/conversion")({
  server: {
    handlers: {
      OPTIONS: ({ request }) => new Response(null, { status: 204, headers: corsHeaders(request) }),
      POST: ({ request }) => handlePost(request),
      GET: ({ request }) => json(request, { error: AFFILIATE_ENABLED ? "method_not_allowed" : "affiliate_paused" }, AFFILIATE_ENABLED ? 405 : 503),
    },
  },
});
