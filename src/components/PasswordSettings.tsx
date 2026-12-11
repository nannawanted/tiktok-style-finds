import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { useTranslation } from "@/lib/i18n";
import { isPwnedPassword } from "@/lib/pwned";
import { isWeakPasswordError, passwordProblems } from "@/lib/password-rules";
import { createOneShotAuthClient } from "@/lib/one-shot-auth-client";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

const field =
  "h-12 w-full rounded-2xl border-[1.5px] border-border bg-background px-4 text-[15px] outline-none focus:border-foreground";

// Changer le mot de passe + se déconnecter de tous les appareils (comme Instagram, Google ou Pinterest).
// L'ancien mot de passe est demandé et vérifié avant tout changement.
export function PasswordSettings() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const [pwOpen, setPwOpen] = useState(false);

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    if (!user?.email || busy) return;
    if (passwordProblems(next).length > 0) return void toast.error(t("auth.pwRulesError"));
    if (next !== confirm) return void toast.error(t("auth.pwNoMatch"));
    if (next === current) return void toast.error(t("security.sameAsCurrent"));
    setBusy(true);
    try {
      if ((await isPwnedPassword(next)) === true) {
        toast.error(t("auth.pwnedPassword"));
        return;
      }
      // 1. Vérifier l'ancien mot de passe, sans toucher à la session en cours
      const check = createOneShotAuthClient();
      const { error: wrong } = await check.auth.signInWithPassword({ email: user.email, password: current });
      if (wrong) {
        toast.error(t("security.wrongCurrent"));
        return;
      }
      // « local » : on ne ferme que la session jetable de la vérification (par défaut, signOut() déconnecte TOUS les appareils)
      void check.auth.signOut({ scope: "local" });
      // 2. Changer le mot de passe
      const { error } = await supabase.auth.updateUser({ password: next });
      if (error) {
        toast.error(isWeakPasswordError(error) ? t("auth.pwRulesError") : t("security.changeError"));
        return;
      }
      // Comme Instagram ou Google : après un changement de mot de passe, les autres appareils sont déconnectés
      void supabase.auth.signOut({ scope: "others" });
      toast.success(t("security.passwordChanged"));
      setCurrent("");
      setNext("");
      setConfirm("");
      setPwOpen(false);
    } catch {
      toast.error(t("security.changeError"));
    } finally {
      setBusy(false);
    }
  }

  async function signOutEverywhere() {
    setConfirmSignOut(false);
    const { error } = await supabase.auth.signOut({ scope: "global" });
    if (error) {
      toast.error(t("security.signOutAllError"));
      return;
    }
    navigate({ to: "/" });
  }

  const rowBtn =
    "inline-flex h-11 shrink-0 items-center rounded-full border-[1.5px] border-border px-4 text-sm font-semibold";

  return (
    <div className="space-y-1">
      {/* Comme Instagram (Paramètres → Mot de passe et sécurité → Changer le mot de passe) : une ligne, puis une fenêtre */}
      <div className="flex items-center justify-between gap-3 py-2">
        <div className="min-w-0">
          <h3 className="text-base font-bold">{t("security.passwordTitle")}</h3>
          <p className="text-sm text-foreground/60">{t("security.passwordRowHint")}</p>
        </div>
        <button type="button" onClick={() => setPwOpen(true)} className={rowBtn}>
          {t("security.changeButton")}
        </button>
      </div>

      <div className="border-t border-border/70 py-2">
        <button
          type="button"
          onClick={() => setConfirmSignOut(true)}
          className="inline-flex h-11 items-center rounded-full border-[1.5px] border-border px-4 text-sm font-semibold"
        >
          {t("security.signOutAll")}
        </button>
      </div>

      <Dialog open={pwOpen} onOpenChange={setPwOpen}>
        <DialogContent>
          <DialogTitle>{t("security.changePassword")}</DialogTitle>
          <DialogDescription className="sr-only">{t("security.passwordRowHint")}</DialogDescription>
          <form onSubmit={changePassword} className="space-y-3" aria-label={t("security.changePassword")}>
            <input type="email" autoComplete="username" value={user?.email ?? ""} readOnly hidden aria-hidden="true" tabIndex={-1} />
            <div>
              <label htmlFor="pw-current" className="sr-only">
                {t("security.currentPassword")}
              </label>
              <input
                id="pw-current"
                type="password"
                autoComplete="current-password"
                value={current}
                onChange={(e) => setCurrent(e.target.value)}
                placeholder={t("security.currentPassword")}
                className={field}
              />
              {/* Comme Instagram : « Mot de passe oublié ? » sous l'ancien mot de passe */}
              <div className="mt-1.5 px-1 text-right">
                <Link to="/mot-de-passe-oublie" onClick={() => setPwOpen(false)} className="text-sm font-semibold text-brand hover:underline">
                  {t("auth.forgotPassword")}
                </Link>
              </div>
            </div>
            <div>
              <label htmlFor="pw-new" className="sr-only">
                {t("security.newPassword")}
              </label>
              <input
                id="pw-new"
                type="password"
                autoComplete="new-password"
                minLength={8}
                value={next}
                onChange={(e) => setNext(e.target.value)}
                placeholder={t("security.newPassword")}
                className={field}
              />
              <p className="mt-1 px-1 text-xs text-foreground/60">{t("auth.passwordHint")}</p>
            </div>
            <div>
              <label htmlFor="pw-confirm" className="sr-only">
                {t("security.confirmNewPassword")}
              </label>
              <input
                id="pw-confirm"
                type="password"
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder={t("security.confirmNewPassword")}
                className={field}
              />
            </div>
            <button
              type="submit"
              disabled={busy || !current || !next || !confirm}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-6 text-[15px] font-bold text-primary-foreground disabled:opacity-50"
            >
              {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              {t("security.changePassword")}
            </button>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={confirmSignOut} onOpenChange={setConfirmSignOut}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("security.signOutAllTitle")}</AlertDialogTitle>
            <AlertDialogDescription>{t("security.signOutAllDesc")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("dashboard.cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={signOutEverywhere}>{t("security.signOutAllConfirm")}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
