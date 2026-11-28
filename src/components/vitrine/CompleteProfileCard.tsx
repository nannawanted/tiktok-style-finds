import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Check, UserRoundPen } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { useTranslation, type TKey } from "@/lib/i18n";
import { SwipeToDelete } from "./SwipeToDelete";

const dismissKey = (id: string) => `wf_profile_card_dismissed_${id}`;

function readDismissed(id: string): boolean {
  try {
    return localStorage.getItem(dismissKey(id)) === "1";
  } catch {
    return false;
  }
}

/**
 * « Complète ton profil », comme la carte d'Instagram : montre ce qui manque, disparaît
 * toute seule quand tout est rempli, et peut être retirée d'un balayage.
 */
export function CompleteProfileCard() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [dismissed, setDismissed] = useState(() => (user ? readDismissed(user.id) : false));

  const { data } = useQuery({
    queryKey: ["profile-completion", user?.id],
    enabled: !!user && !dismissed,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("creators")
        .select("profile_image, bio, interests, tiktok_url, instagram_url")
        .eq("id", user!.id)
        .maybeSingle();
      if (error) throw error;
      return data as { profile_image: string | null; bio: string | null; interests: string[] | null; tiktok_url: string | null; instagram_url: string | null } | null;
    },
  });

  if (!user || dismissed || !data) return null;

  const steps: { key: TKey; done: boolean }[] = [
    { key: "engage.stepPhoto", done: !!data.profile_image },
    { key: "engage.stepBio", done: !!data.bio?.trim() },
    { key: "engage.stepStyles", done: (data.interests?.length ?? 0) > 0 },
    { key: "engage.stepLink", done: !!(data.tiktok_url || data.instagram_url) },
  ];
  const doneCount = steps.filter((s) => s.done).length;
  if (doneCount === steps.length) return null;

  function dismiss() {
    setDismissed(true);
    try {
      localStorage.setItem(dismissKey(user!.id), "1");
    } catch {
      /* stockage indisponible : la carte reviendra au prochain chargement */
    }
  }

  return (
    <SwipeToDelete onDelete={dismiss} className="mb-5 rounded-2xl" rowClassName="rounded-2xl bg-surface">
      <Link to="/dashboard/settings" className="block rounded-2xl border border-border px-4 py-3.5">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <UserRoundPen className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold">{t("engage.completeProfile")} →</p>
            <p className="text-xs text-muted-foreground">
              {t("engage.completeProgress").replace("{n}", String(doneCount)).replace("{total}", String(steps.length))}
            </p>
          </div>
        </div>
        <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-border/60" aria-hidden="true">
          <div className="h-full rounded-full bg-primary transition-[width] duration-500" style={{ width: `${(doneCount / steps.length) * 100}%` }} />
        </div>
        <ul className="mt-2.5 flex flex-wrap gap-1.5">
          {steps.map((s) => (
            <li
              key={s.key}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${s.done ? "bg-emerald-50 text-emerald-700 line-through decoration-emerald-700/40" : "bg-background text-foreground"}`}
            >
              {s.done && <Check className="h-3 w-3" aria-hidden="true" />} {t(s.key)}
            </li>
          ))}
        </ul>
      </Link>
    </SwipeToDelete>
  );
}
