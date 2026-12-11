// Lien « mot de passe oublié » : au chargement de la page, supabase-js lit le jeton dans l'adresse
// (#access_token=…&type=recovery), ouvre la session, puis EFFACE le jeton de l'adresse. L'événement
// PASSWORD_RECOVERY part avant que les pages ne s'affichent. On note donc la récupération ici, tout au début
// (ce fichier est importé par le fournisseur de connexion, présent dès le chargement du site).
import { supabase } from "@/integrations/supabase/client";

const FLAG = "wf_recovery";
const ERROR_FLAG = "wf_recovery_error";
export const RESET_PATH = "/reinitialiser-mot-de-passe";

// Le drapeau « récupération en cours » est durable (localStorage) : si la personne clique sur le lien puis ferme
// l'onglet sans choisir de mot de passe, la session « récupération » est fermée à la visite suivante (voir
// abortAbandonedRecovery). Le drapeau d'erreur, lui, ne vaut que pour l'onglet (sessionStorage).
function safeSet(key: string) {
  try {
    (key === FLAG ? localStorage : sessionStorage).setItem(key, "1");
  } catch {
    /* navigation privée stricte : la page se rabat sur la session ouverte */
  }
}

// Vrai quand on est en train d'envoyer la personne vers la page de nouveau mot de passe : on ne ferme pas sa session
let redirecting = false;

if (typeof window !== "undefined") {
  const h = window.location.hash;
  const q = window.location.search;
  if (/type=recovery/.test(h)) {
    safeSet(FLAG);
    // Le lien a atterri ailleurs que sur la page de nouveau mot de passe : l'événement ci-dessous va l'y envoyer
    if (!window.location.pathname.startsWith(RESET_PATH)) redirecting = true;
  }
  // lien expiré ou déjà utilisé : Supabase renvoie error=… (et error_code=otp_expired) dans l'adresse
  if (/error(_code)?=/.test(h) || /[?&]error(_code)?=/.test(q)) safeSet(ERROR_FLAG);

  supabase.auth.onAuthStateChange((event) => {
    if (event !== "PASSWORD_RECOVERY") return;
    safeSet(FLAG);
    // Si le lien a atterri ailleurs que sur la page de nouveau mot de passe (réglage de redirection de Supabase),
    // on y envoie la personne : sans ça, le bouton de l'e-mail semble ne rien faire.
    if (!window.location.pathname.startsWith(RESET_PATH)) {
      redirecting = true;
      window.location.replace(RESET_PATH);
    }
  });
}

function has(key: string): boolean {
  try {
    return (key === FLAG ? localStorage : sessionStorage).getItem(key) === "1";
  } catch {
    return false;
  }
}

export const hasRecoveryFlag = () => has(FLAG);
export const hasRecoveryError = () => has(ERROR_FLAG);
export function clearRecoveryFlags() {
  try {
    localStorage.removeItem(FLAG);
    sessionStorage.removeItem(ERROR_FLAG);
  } catch {
    /* rien */
  }
}

/**
 * Le lien « mot de passe oublié » ne sert qu'à choisir un nouveau mot de passe : tant que ce n'est pas fait,
 * la session ouverte par le lien ne doit pas donner accès au reste du site (comme chez Instagram ou Google).
 * Si la personne quitte la page de nouveau mot de passe, ou revient plus tard sans l'avoir terminée,
 * cette session est fermée sur cet appareil.
 */
export function abortAbandonedRecovery(pathname: string) {
  if (redirecting || !hasRecoveryFlag() || pathname.startsWith(RESET_PATH)) return;
  clearRecoveryFlags();
  void supabase.auth.signOut({ scope: "local" });
}
