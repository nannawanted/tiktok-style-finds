import { useNavigate, useRouter } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useTranslation } from "@/lib/i18n";

/**
 * Flèche retour comme dans les applis : revient à la page précédente.
 * Si on est arrivé directement sur la page (lien partagé), va à `fallback`.
 */
export function BackButton({ fallback = "/dashboard", className = "" }: { fallback?: string; className?: string }) {
  const { t } = useTranslation();
  const router = useRouter();
  const navigate = useNavigate();
  return (
    <button
      type="button"
      aria-label={t("studio.back")}
      onClick={() => (router.history.canGoBack() ? router.history.back() : navigate({ to: fallback }))}
      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-surface transition-transform active:scale-95 ${className}`}
    >
      <ArrowLeft className="h-5 w-5" aria-hidden="true" />
    </button>
  );
}
