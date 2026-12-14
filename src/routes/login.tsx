import { createFileRoute, Link, useNavigate, useRouter } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { useTranslation } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/PasswordInput";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { safeRedirect } from "@/components/AuthPrompt";
import { InAppLoginHint } from "@/components/InAppLoginHint";

import { BRAND_NAME } from "@/lib/site";
export const Route = createFileRoute("/login")({
  ssr: false,
  validateSearch: (s: Record<string, unknown>): { redirect?: string } => ({ redirect: safeRedirect(s.redirect) }),
  head: () => ({ meta: [{ title: `Connexion — ${BRAND_NAME}` }] }),
  component: LoginPage,
});

function LoginPage() {
  const { t } = useTranslation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [needsConfirm, setNeedsConfirm] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const navigate = useNavigate();
  // Après la connexion : retour sur la page d'où vient la personne (sinon son espace)
  const { redirect: back } = Route.useSearch();
  const router = useRouter();
  const goAfter = () => (back ? router.history.push(back) : navigate({ to: "/dashboard" }));
  const { user } = useAuth();

  // Compte à rebours avant de pouvoir redemander un e-mail (évite d'inonder la boîte mail)
  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(id);
  }, [cooldown]);

  async function resendConfirmation() {
    if (cooldown > 0 || !email) return;
    setCooldown(60);
    const { error } = await supabase.auth.resend({ type: "signup", email: email.trim(), options: { emailRedirectTo: window.location.origin } });
    if (error) toast.error(t("auth.resendError"));
    else toast.success(t("auth.resendSent"));
  }

  useEffect(() => {
    if (user) goAfter();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) {
      if (error.message.toLowerCase().includes("email not confirmed")) {
        toast.error(t("auth.emailNotConfirmed"));
        setNeedsConfirm(true);
      } else {
        toast.error(t("auth.invalidCreds"));
      }
      return;
    }
    toast.success(t("auth.welcome"));
    goAfter();
  }

 return (
    <main className="mx-auto max-w-sm px-4 py-10">
      <div className="rounded-xl bg-white p-6 shadow-card">
        <h1 className="text-2xl font-black">{t("auth.loginTitle")}</h1>
        <InAppLoginHint target={back ?? "/dashboard"} className="mt-4" />
        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <div>
            <Label htmlFor="email">{t("auth.email")}</Label>
            <Input id="email" name="email" type="email" autoComplete="username" inputMode="email" autoCapitalize="none" autoCorrect="off" spellCheck={false} required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="password">{t("auth.password")}</Label>
            <PasswordInput id="password" name="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
            <div className="mt-1.5 text-right">
              <Link to="/mot-de-passe-oublie" className="text-sm font-semibold text-brand hover:underline">{t("auth.forgotPassword")}</Link>
            </div>
          </div>
          {needsConfirm && (
            <button
              type="button"
              onClick={resendConfirmation}
              disabled={cooldown > 0}
              className="w-full rounded-full border-[1.5px] border-border px-4 py-2.5 text-sm font-semibold disabled:opacity-60"
            >
              {cooldown > 0 ? t("auth.resendWait").replace("{n}", String(cooldown)) : t("auth.resendConfirm")}
            </button>
          )}
          <Button type="submit" disabled={loading} className="w-full bg-brand text-brand-foreground hover:bg-brand/90">
            {loading ? t("auth.loggingIn") : t("auth.login")}
          </Button>
        </form>
        <p className="mt-4 text-center text-sm text-muted-foreground">
          {t("auth.noAccount")}{" "}
          <Link to="/signup" search={{ redirect: back }} className="font-semibold text-brand hover:underline">{t("auth.signupLink")}</Link>
        </p>
      </div>
    </main>
  );
}
