import { createClient } from "@supabase/supabase-js";

/**
 * Client Supabase jetable (rien n'est gardé dans le navigateur) : sert uniquement à vérifier un mot de passe
 * sans toucher à la session en cours. Même gestion des clés « sb_publishable_ » que le client principal.
 */
export function createOneShotAuthClient() {
  const url = import.meta.env.VITE_SUPABASE_URL as string;
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string;
  const customFetch: typeof fetch = (input, init) => {
    const headers = new Headers(typeof Request !== "undefined" && input instanceof Request ? input.headers : undefined);
    if (init?.headers) new Headers(init.headers).forEach((value, k) => headers.set(k, value));
    if (key.startsWith("sb_publishable_") && headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
    headers.set("apikey", key);
    return fetch(input, { ...init, headers });
  };
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: customFetch },
  });
}
