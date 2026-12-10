// Lien « mot de passe oublié » : au chargement de la page, supabase-js lit le jeton dans l'adresse
// (#access_token=…&type=recovery), ouvre la session, puis EFFACE le jeton de l'adresse. L'événement
// PASSWORD_RECOVERY part avant que les pages ne s'affichent. On note donc la récupération ici, tout au début
// (ce fichier est importé par le fournisseur de connexion, présent dès le chargement du site).
import { supabase } from "@/integrations/supabase/client";

const FLAG = "wf_recovery";
const ERROR_FLAG = "wf_recovery_error";
export const RESET_PATH = "/reinitialiser-mot-de-passe";

function safeSet(key: string) {
  try {
    sessionStorage.setItem(key, "1");
  } catch {
    /* navigation privée stricte : la page se rabat sur la session ouverte */
  }
}

if (typeof window !== "undefined") {
  const h = window.location.hash;
  const q = window.location.search;
  if (/type=recovery/.test(h)) safeSet(FLAG);
  // lien expiré ou déjà utilisé : Supabase renvoie error=… (et error_code=otp_expired) dans l'adresse
  if (/error(_code)?=/.test(h) || /[?&]error(_code)?=/.test(q)) safeSet(ERROR_FLAG);

  supabase.auth.onAuthStateChange((event) => {
    if (event !== "PASSWORD_RECOVERY") return;
    safeSet(FLAG);
    // Si le lien a atterri ailleurs que sur la page de nouveau mot de passe (réglage de redirection de Supabase),
    // on y envoie la personne : sans ça, le bouton de l'e-mail semble ne rien faire.
    if (!window.location.pathname.startsWith(RESET_PATH)) window.location.replace(RESET_PATH);
  });
}

function has(key: string): boolean {
  try {
    return sessionStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

export const hasRecoveryFlag = () => has(FLAG);
export const hasRecoveryError = () => has(ERROR_FLAG);
export function clearRecoveryFlags() {
  try {
    sessionStorage.removeItem(FLAG);
    sessionStorage.removeItem(ERROR_FLAG);
  } catch {
    /* rien */
  }
}
