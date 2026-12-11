import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useTranslation } from "@/lib/i18n";
import { isPwnedPassword } from "@/lib/pwned";
import { isWeakPasswordError, passwordProblems } from "@/lib/password-rules";
import { clearRecoveryFlags, hasRecoveryError, hasRecoveryFlag } from "@/lib/recovery-flag";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/PasswordInput";
import { toast } from "sonner";
import { BRAND_NAME } from "@/lib/site";

export const Route = createFileRoute("/reinitialiser-mot-de-passe")({
  ssr: false,
  head: () => ({ meta: [{ title: `Nouveau mot de passe — ${BRAND_NAME}` }, { name: "robots", content: "noindex" }] }),
  component: ResetPasswordPage,
});

type Status = "checking" | "ready" | "invalid";

function ResetPasswordPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [status, setStatus] = useState<Status>("checking");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);

  // Le lien de l'e-mail ouvre cette page avec un jeton dans l'adresse : Supabase le lit tout seul, ouvre une session
  // « récupération » puis efface le jeton de l'adresse. On s'appuie donc sur la mémoire de recovery-flag.ts
  // (écrite au tout début du chargement) et sur la session ouverte, pas sur l'adresse. Un lien expiré ou déjà
  // utilisé revient avec une erreur, notée au même endroit.
  useEffect(() => {
    if (hasRecoveryError()) {
      setStatus("invalid");
      return;
    }
    let cancelled = false;
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setStatus("ready");
    });
    // On laisse jusqu'à ~4 secondes à la session pour s'ouvrir (réseau lent), en vérifiant plusieurs fois
    (async () => {
      for (let i = 0; i < 8 && !cancelled; i++) {
        const { data } = await supabase.auth.getSession();
        if (data.session && hasRecoveryFlag()) {
          setStatus("ready");
          return;
        }
        await new Promise((r) => setTimeout(r, 500));
      }
      if (!cancelled) setStatus((s) => (s === "checking" ? "invalid" : s));
    })();
    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
    };
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (passwordProblems(password).length > 0) return void toast.error(t("auth.pwRulesError"));
    if (password !== confirm) return void toast.error(t("auth.pwNoMatch"));
    setBusy(true);
    try {
      if ((await isPwnedPassword(password)) === true) {
        toast.error(t("auth.pwnedPassword"));
        return;
      }
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        toast.error(isWeakPasswordError(error) ? t("auth.pwRulesError") : t("security.changeError"));
        return;
      }
      // Comme Instagram ou Google : après un changement de mot de passe, les autres appareils sont déconnectés
      void supabase.auth.signOut({ scope: "others" });
      clearRecoveryFlags();
      toast.success(t("auth.resetDone"));
      navigate({ to: "/dashboard" });
    } catch {
      toast.error(t("security.changeError"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-sm px-4 py-10">
      <div className="rounded-xl bg-white p-6 shadow-card">
        <h1 className="text-2xl font-black">{t("auth.resetTitle")}</h1>
        {status === "checking" && <p role="status" className="mt-4 text-sm text-muted-foreground">{t("auth.resetChecking")}</p>}
        {status === "invalid" && (
          <div className="mt-4 space-y-4">
            <p role="alert" className="text-[15px] leading-relaxed text-foreground/80">{t("auth.resetInvalid")}</p>
            <Link to="/mot-de-passe-oublie" className="inline-flex h-11 items-center rounded-full bg-brand px-5 text-sm font-bold text-brand-foreground">{t("auth.resetNewLink")}</Link>
          </div>
        )}
        {status === "ready" && (
          <form onSubmit={onSubmit} className="mt-4 space-y-4">
            <div>
              <Label htmlFor="new-password">{t("security.newPassword")}</Label>
              <PasswordInput id="new-password" name="new-password" autoComplete="new-password" minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} />
              <p className="mt-1 text-xs text-muted-foreground">{t("auth.passwordHint")}</p>
            </div>
            <div>
              <Label htmlFor="confirm-password">{t("security.confirmNewPassword")}</Label>
              <PasswordInput id="confirm-password" name="confirm-password" autoComplete="new-password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} />
            </div>
            <Button type="submit" disabled={busy || !password || !confirm} className="w-full bg-brand text-brand-foreground hover:bg-brand/90">
              {t("auth.resetSubmit")}
            </Button>
          </form>
        )}
      </div>
    </main>
  );
}
