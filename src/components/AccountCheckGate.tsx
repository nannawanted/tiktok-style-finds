import { useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { useTranslation } from "@/lib/i18n";
import { TERMS_VERSION } from "@/lib/legal";

// Les pages juridiques restent lisibles pendant la vérification
const ALLOWED = /^\/(legal|conditions|regles|confidentialite|cookies|dsa|droits-auteur|mentions-legales)(\/|$)/;

type AccountCheck = { birth_date: string | null; terms_accepted_at: string | null; is_admin: boolean | null; blocked_at: string | null };

/**
 * Comptes créés avant la vérification de l'âge et l'acceptation enregistrée des conditions :
 * à la prochaine connexion, on demande la date de naissance et l'accord, comme Instagram
 * (« Ajoute ta date de naissance »). Moins de 18 ans : le compte est suspendu (écran de suspension).
 * Le compte administrateur n'est pas concerné (il gère le site, ce n'est pas un compte d'utilisateur).
 */
export function AccountCheckGate() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const qc = useQueryClient();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [birth, setBirth] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);

  const { data } = useQuery({
    queryKey: ["account-check", user?.id],
    enabled: !!user,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("creators")
        .select("birth_date, terms_accepted_at, is_admin, blocked_at")
        .eq("id", user!.id)
        .maybeSingle();
      if (error) throw error;
      return (data as AccountCheck | null) ?? null;
    },
  });

  if (!user || !data || data.is_admin || data.blocked_at) return null;
  if (data.birth_date && data.terms_accepted_at) return null;
  if (ALLOWED.test(path)) return null;

  const today = new Date().toISOString().slice(0, 10);

  async function confirm() {
    if (!data?.birth_date && (!birth || birth > today || birth < "1900-01-01")) return toast.error(t("accountCheck.badDate"));
    if (!accepted) return toast.error(t("accountCheck.mustAccept"));
    setBusy(true);
    const { data: result, error } = await supabase.rpc(
      "complete_account_check" as never,
      { p_birth_date: data?.birth_date ?? birth, p_terms_version: TERMS_VERSION } as never,
    );
    setBusy(false);
    if (error) return toast.error(error.message.includes("bad_birth_date") ? t("accountCheck.badDate") : t("accountCheck.error"));
    await Promise.all([
      qc.invalidateQueries({ queryKey: ["account-check", user?.id] }),
      qc.invalidateQueries({ queryKey: ["my-account-status", user?.id] }),
      qc.invalidateQueries({ queryKey: ["moderation-notices", user?.id] }),
      qc.invalidateQueries({ queryKey: ["my-terms-version", user?.id] }),
    ]);
    if ((result as unknown as string) === "ok") toast.success(t("termsGate.thanks"));
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/50 p-3 sm:items-center" role="dialog" aria-modal="true" aria-labelledby="account-check-title">
      <div className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-[28px] bg-card p-5 shadow-xl">
        <h2 id="account-check-title" className="font-display text-2xl font-bold">
          {t("accountCheck.title")}
        </h2>
        <p className="mt-1 text-sm text-foreground/75">{t("accountCheck.intro")}</p>

        {!data.birth_date && (
          <label className="mt-4 block">
            <span className="text-sm font-semibold">{t("accountCheck.birthDate")}</span>
            <input
              type="date"
              autoComplete="bday"
              max={today}
              min="1900-01-01"
              value={birth}
              onChange={(e) => setBirth(e.target.value)}
              className="mt-1.5 h-12 w-full rounded-2xl border-[1.5px] border-border bg-surface px-4 text-base"
            />
            <span className="mt-1 block text-xs text-muted-foreground">{t("accountCheck.birthPrivate")}</span>
          </label>
        )}

        <label className="mt-4 flex items-start gap-3 rounded-2xl bg-surface p-3.5 text-sm leading-snug">
          <input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-ink)]" />
          <span>
            {t("accountCheck.acceptBefore")}{" "}
            <Link to="/conditions" target="_blank" rel="noopener" className="font-semibold underline">
              {t("accountCheck.terms")}
            </Link>{" "}
            {t("accountCheck.and")}{" "}
            <Link to="/confidentialite" target="_blank" rel="noopener" className="font-semibold underline">
              {t("accountCheck.privacy")}
            </Link>
            .
          </span>
        </label>

        <button
          type="button"
          disabled={busy}
          onClick={confirm}
          className="mt-4 flex h-12 w-full items-center justify-center rounded-full bg-ink text-sm font-bold text-surface disabled:opacity-50"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : t("accountCheck.confirm")}
        </button>
        <button
          type="button"
          onClick={() => void supabase.auth.signOut()}
          className="mt-2 h-11 w-full rounded-full text-sm font-semibold text-foreground/70 underline underline-offset-4"
        >
          {t("accountCheck.signOut")}
        </button>
      </div>
    </div>
  );
}
