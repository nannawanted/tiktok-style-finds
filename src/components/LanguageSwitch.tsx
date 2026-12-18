import { Globe } from "lucide-react";
import { useTranslation } from "../lib/i18n";

/**
 * Choix de la langue.
 * compact = un seul bouton (globe + langue actuelle) qui bascule FR ⇄ EN,
 * pour la barre du haut sur téléphone, comme Zara ou Vinted.
 */
export function LanguageSwitch({ className = "", compact = false }: { className?: string; compact?: boolean }) {
  const { lang, setLang } = useTranslation();

  if (compact) {
    const next = lang === "fr" ? "en" : "fr";
    return (
      <button
        type="button"
        onClick={() => setLang(next)}
        aria-label={lang === "fr" ? "Langue : français. Passer en anglais" : "Language: English. Switch to French"}
        className={`flex h-11 items-center gap-1.5 rounded-full bg-surface px-3 text-sm font-bold ${className}`}
      >
        <Globe className="h-4 w-4" aria-hidden="true" />
        {lang.toUpperCase()}
      </button>
    );
  }

  return (
    <div className={`flex items-center rounded-full border border-border bg-card p-0.5 text-xs font-bold ${className}`}>
      <button
        onClick={() => setLang("fr")}
        className={`px-2.5 py-1 rounded-full transition-colors ${
          lang === "fr" ? "bg-primary text-primary-foreground" : "text-foreground/60 hover:text-foreground"
        }`}
        aria-pressed={lang === "fr"}
      >
        FR
      </button>
      <button
        onClick={() => setLang("en")}
        className={`px-2.5 py-1 rounded-full transition-colors ${
          lang === "en" ? "bg-primary text-primary-foreground" : "text-foreground/60 hover:text-foreground"
        }`}
        aria-pressed={lang === "en"}
      >
        EN
      </button>
    </div>
  );
}
