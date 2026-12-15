import { Link } from "@tanstack/react-router";
import { Crown } from "lucide-react";
import { useTranslation } from "@/lib/i18n";

/** Badge « Créateur fondateur n°X » (les 100 premiers parrains), à vie. */
export function FounderBadge({ rank, compact = false }: { rank: number; compact?: boolean }) {
  const { t } = useTranslation();
  const label = t("referral.badgeLabel").replace("{n}", String(rank));
  if (compact) {
    return (
      <span title={label} aria-label={label} className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#C9A227] text-white">
        <Crown className="h-3 w-3" aria-hidden="true" />
      </span>
    );
  }
  return (
    <Link
      to="/parrainage"
      className="inline-flex items-center gap-1.5 rounded-full bg-[#C9A227]/15 px-3 py-1 text-xs font-bold text-[#7A5E00] ring-1 ring-[#C9A227]/50 dark:text-[#E8C65A]"
    >
      <Crown className="h-3.5 w-3.5" aria-hidden="true" />
      {label}
    </Link>
  );
}
