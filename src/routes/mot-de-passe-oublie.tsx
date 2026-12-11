import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useTranslation } from "@/lib/i18n";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { BRAND_NAME } from "@/lib/site";

export const Route = createFileRoute("/mot-de-passe-oublie")({
  ssr: false,
  head: () => ({ meta: [{ title: `Mot de passe oublié — ${BRAND_NAME}` }, { name: "robots", content: "noindex" }] }),
  component: ForgotPasswordPage,
});

// Comme Instagram ou Google : le message est le même que le compte existe ou non (on ne révèle pas qui est inscrit).
function ForgotPasswordPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [email, setEmail] = useState("");
  // Quand on arrive depuis « Changer le mot de passe » (connecté), l'adresse du compte est déjà remplie
  useEffect(() => {
    if (user?.email) setEmail((e) => e || user.email!);
  }, [user?.email]);
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reinitialiser-mot-de-passe`,
    });
    setLoading(false);
    // Une erreur « trop de demandes » ou d'envoi : message neutre, sans dire si l'adresse existe
    if (error && error.status !== 400) {
      toast.error(t("auth.resetError"));
      return;
    }
    setSent(true);
  }

  return (
    <main className="mx-auto max-w-sm px-4 py-10">
      <div className="rounded-xl bg-white p-6 shadow-card">
        <h1 className="text-2xl font-black">{t("auth.forgotTitle")}</h1>
        {sent ? (
          <p role="status" className="mt-4 text-[15px] leading-relaxed text-foreground/80">{t("auth.resetSent")}</p>
        ) : (
          <form onSubmit={onSubmit} className="mt-4 space-y-4">
            <p className="text-sm text-muted-foreground">{t("auth.forgotIntro")}</p>
            <div>
              <Label htmlFor="email">{t("auth.email")}</Label>
              <Input id="email" name="email" type="email" autoComplete="username" inputMode="email" autoCapitalize="none" autoCorrect="off" spellCheck={false} required value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <Button type="submit" disabled={loading || !email} className="w-full bg-brand text-brand-foreground hover:bg-brand/90">
              {loading ? t("auth.sendingResetLink") : t("auth.sendResetLink")}
            </Button>
          </form>
        )}
        <p className="mt-4 text-center text-sm">
          <Link to="/login" search={{ redirect: undefined }} className="font-semibold text-brand hover:underline">{t("auth.backToLogin")}</Link>
        </p>
      </div>
    </main>
  );
}
