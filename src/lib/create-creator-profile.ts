import { createServerFn } from "@tanstack/react-start";
import { TERMS_VERSION } from "@/lib/legal";
import { USERNAME_PATTERN, isReservedUsername } from "./username-rules";

/** Renvoie la date (AAAA-MM-JJ) si elle est valide et que la personne a 18 ans ou plus, sinon null. */
export function adultBirthDate(raw: unknown): string | null {
  if (typeof raw !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(raw)) return null;
  const [y, m, d] = raw.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d || y < 1900) return null;
  const now = new Date();
  const adultSince = new Date(Date.UTC(now.getUTCFullYear() - 18, now.getUTCMonth(), now.getUTCDate()));
  return date <= adultSince ? raw : null;
}

type Result = { ok: true } | { ok: false; error: string };

/**
 * Vérifie le jeton anti-robot Cloudflare Turnstile auprès de Cloudflare (côté serveur, comme le demande
 * leur documentation). Seulement à l'inscription : la connexion reste protégée par les limites d'essais
 * de Supabase. Tant que TURNSTILE_SECRET_KEY n'est pas configurée sur Vercel, la vérification est sautée
 * (rien n'est bloqué).
 */
async function captchaOk(token: unknown): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return true;
  if (typeof token !== "string" || !token || token.length > 2048) return false;
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ secret, response: token }),
      signal: AbortSignal.timeout(8000),
    });
    const out = (await res.json()) as { success?: boolean };
    return out.success === true;
  } catch {
    // Cloudflare injoignable : on ne bloque pas une vraie inscription pour une panne chez eux
    return true;
  }
}

// Le profil doit être créé juste après l'inscription : passé ce délai, cet
// endpoint ne sert plus à rien (et ne doit pas pouvoir être rejoué plus tard).
const MAX_ACCOUNT_AGE_MS = 15 * 60 * 1000;

// Créer la ligne creator via le service role plutôt que le client
// authentifié : au moment de l'inscription, si la confirmation d'email est
// activée, l'utilisateur n'a pas encore de session active (auth.uid() est
// vide), donc un insert classique soumis aux policies RLS échouerait.
//
// Comme cet endpoint est appelable sans session, il ne fait confiance qu'à
// l'identifiant du compte : le username est relu depuis les métadonnées
// enregistrées par Supabase Auth lors de l'inscription (jamais depuis la
// requête), puis re-validé ici — les vérifications faites dans le navigateur
// peuvent être contournées en appelant directement cette fonction.
export const createCreatorProfile = createServerFn({ method: "POST" })
  .inputValidator((data: { userId: string; captchaToken?: string }) => data)
  .handler(async ({ data }): Promise<Result> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: userData, error: userError } = await supabaseAdmin.auth.admin.getUserById(data.userId);
    if (userError || !userData?.user) return { ok: false, error: "invalid_account" };

    const createdAt = new Date(userData.user.created_at).getTime();
    if (!Number.isFinite(createdAt) || Date.now() - createdAt > MAX_ACCOUNT_AGE_MS) {
      return { ok: false, error: "invalid_account" };
    }

    // Anti-robot : jeton invalide → le compte qui vient d'être créé est supprimé, aucun profil
    if (!(await captchaOk(data.captchaToken))) {
      await supabaseAdmin.auth.admin.deleteUser(userData.user.id);
      return { ok: false, error: "captcha" };
    }

    const rawUsername = userData.user.user_metadata?.username;
    const username = typeof rawUsername === "string" ? rawUsername.trim().toLowerCase() : "";
    if (!USERNAME_PATTERN.test(username) || isReservedUsername(username)) {
      return { ok: false, error: "invalid_username" };
    }

    // Site réservé aux 18 ans et plus : date de naissance relue depuis les métadonnées du compte
    // (jamais depuis la requête) et revérifiée ici. Mineur → le compte est supprimé, rien n'est gardé.
    const birthDate = adultBirthDate(userData.user.user_metadata?.birth_date);
    if (!birthDate) {
      await supabaseAdmin.auth.admin.deleteUser(userData.user.id);
      return { ok: false, error: "underage" };
    }

    // Parrainage : pseudo du parrain relu dans les métadonnées du compte, revérifié ici
    // (créateur existant, non bloqué, pas soi-même). Sinon on l'ignore sans bloquer l'inscription.
    let referredBy: string | null = null;
    const rawInvite = userData.user.user_metadata?.invited_by;
    const invite = typeof rawInvite === "string" ? rawInvite.trim().toLowerCase() : "";
    if (invite && invite !== username && USERNAME_PATTERN.test(invite)) {
      const { data: ref } = await supabaseAdmin.from("creators").select("id, blocked_at").eq("username", invite).maybeSingle();
      const r = ref as { id: string; blocked_at: string | null } | null;
      if (r && !r.blocked_at && r.id !== userData.user.id) referredBy = r.id;
    }

    const { error } = await supabaseAdmin.from("creators").insert({
      id: userData.user.id,
      username,
      referred_by: referredBy,
      birth_date: birthDate,
      // Preuve de l'acceptation des conditions à l'inscription (version + date)
      terms_version: TERMS_VERSION,
      terms_accepted_at: new Date().toISOString(),
    } as never);

    if (error) return { ok: false, error: error.message };
    return { ok: true };
  });
