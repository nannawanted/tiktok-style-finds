import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { useRouterState } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { abortAbandonedRecovery } from "@/lib/recovery-flag";
import { reportLogin } from "@/lib/login-report";
import { useTranslation } from "@/lib/i18n";

type AuthCtx = {
  user: User | null;
  session: Session | null;
  loading: boolean;
};

const AuthContext = createContext<AuthCtx>({ user: null, session: null, loading: true });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const { lang } = useTranslation();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  // Session « récupération de mot de passe » abandonnée : on la ferme dès qu'on sort de la page de nouveau mot de passe
  useEffect(() => {
    abortAbandonedRecovery(pathname);
  }, [pathname]);

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      setLoading(false);
    });
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  // Alerte « nouvelle connexion » : on signale cet appareil une fois par session de navigation
  const userId = session?.user?.id;
  const accessToken = session?.access_token;
  useEffect(() => {
    if (userId && accessToken) void reportLogin(userId, accessToken);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  // La langue du compte suit celle choisie sur le site : c'est elle qui décide de la langue des e-mails
  // (comme chez Instagram ou Google). Petit délai : au chargement, la langue enregistrée est lue juste après le premier affichage.
  const accountLang = session?.user?.user_metadata?.language as string | undefined;
  useEffect(() => {
    if (!userId || accountLang === lang) return;
    const id = setTimeout(() => {
      void supabase.auth.updateUser({ data: { language: lang } });
    }, 1500);
    return () => clearTimeout(id);
  }, [userId, lang, accountLang]);

  return (
    <AuthContext.Provider value={{ user: session?.user ?? null, session, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
