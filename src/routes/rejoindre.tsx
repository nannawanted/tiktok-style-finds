import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BarChart3, Camera, Gift, Link2, ShieldCheck, Smartphone } from "lucide-react";
import { useTranslation, type TKey } from "@/lib/i18n";
import { useAuth } from "@/lib/auth-context";
import { BRAND_COMPACT, SITE_URL, DEFAULT_OG_IMAGE } from "@/lib/site";

// Page « Devenir créateur », sur le modèle des pages créateurs de LTK ou Linktree :
// le site expliqué en 10 secondes, 3 étapes, ce que le créateur y gagne, les questions fréquentes.
export const Route = createFileRoute("/rejoindre")({
  head: () => ({
    meta: [
      { title: `Crée ta page créateur — ${BRAND_COMPACT}` },
      {
        name: "description",
        content: "Publie tes tenues avec le lien de chaque pièce et mets ta page en bio : tes abonnés retrouvent ton look en un clic. Gratuit.",
      },
      { property: "og:url", content: `${SITE_URL}/rejoindre` },
      { property: "og:image", content: DEFAULT_OG_IMAGE },
    ],
    links: [{ rel: "canonical", href: `${SITE_URL}/rejoindre` }],
  }),
  component: JoinPage,
});

const STEPS: { icon: typeof Camera; title: TKey; text: TKey }[] = [
  { icon: Camera, title: "join.step1Title", text: "join.step1Text" },
  { icon: Link2, title: "join.step2Title", text: "join.step2Text" },
  { icon: Smartphone, title: "join.step3Title", text: "join.step3Text" },
];

const PERKS: { icon: typeof Camera; title: TKey; text: TKey }[] = [
  { icon: BarChart3, title: "join.perkStatsTitle", text: "join.perkStatsText" },
  { icon: Gift, title: "join.perkFreeTitle", text: "join.perkFreeText" },
  { icon: ShieldCheck, title: "join.perkOwnTitle", text: "join.perkOwnText" },
];

const FAQ: { q: TKey; a: TKey }[] = [
  { q: "join.faqPriceQ", a: "join.faqPriceA" },
  { q: "join.faqFollowersQ", a: "join.faqFollowersA" },
  { q: "join.faqAgeQ", a: "join.faqAgeA" },
  { q: "join.faqDeleteQ", a: "join.faqDeleteA" },
];

function JoinPage() {
  const { t } = useTranslation();
  const { user } = useAuth();

  const cta = user ? (
    <Link
      to="/dashboard/post/new"
      className="inline-flex h-14 items-center gap-2 rounded-full bg-ink px-7 text-[16px] font-bold text-surface shadow-lg transition-transform hover:-translate-y-0.5 active:scale-[0.98]"
    >
      {t("join.ctaLoggedIn")} <ArrowRight className="h-4 w-4" aria-hidden="true" />
    </Link>
  ) : (
    <Link
      to="/signup"
      className="inline-flex h-14 items-center gap-2 rounded-full bg-ink px-7 text-[16px] font-bold text-surface shadow-lg transition-transform hover:-translate-y-0.5 active:scale-[0.98]"
    >
      {t("join.cta")} <ArrowRight className="h-4 w-4" aria-hidden="true" />
    </Link>
  );

  return (
    <main className="pb-16">
      {/* En 10 secondes */}
      <section className="mx-auto max-w-3xl px-4 pb-10 pt-10 text-center md:px-6 md:pt-16">
        <p className="fade-up text-[13px] font-bold uppercase tracking-[0.14em] text-primary">{t("join.eyebrow")}</p>
        <h1 className="fade-up font-display mt-3 text-[40px] font-bold leading-[1.03] sm:text-6xl" style={{ animationDelay: "80ms" }}>
          {t("join.title")}
        </h1>
        <p className="fade-up mx-auto mt-5 max-w-xl text-[17px] leading-relaxed text-foreground/75" style={{ animationDelay: "160ms" }}>
          {t("join.subtitle")}
        </p>
        <div className="fade-up mt-7 flex flex-col items-center gap-2" style={{ animationDelay: "240ms" }}>
          {cta}
          {!user && <p className="text-xs text-muted-foreground">{t("join.ctaNote")}</p>}
        </div>
      </section>

      {/* 3 étapes */}
      <section className="mx-auto max-w-5xl px-4 md:px-6" aria-labelledby="join-steps">
        <h2 id="join-steps" className="font-display mb-5 text-center text-3xl font-bold">
          {t("join.stepsTitle")}
        </h2>
        <ol className="grid gap-3 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <li
              key={s.title}
              className="fade-up relative rounded-[28px] bg-surface p-6 shadow-sm"
              style={{ animationDelay: `${120 + i * 100}ms` }}
            >
              <span className="absolute right-5 top-4 font-display text-5xl font-bold text-foreground/10" aria-hidden="true">
                {i + 1}
              </span>
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary/10 text-primary">
                <s.icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="mt-4 text-lg font-bold">{t(s.title)}</h3>
              <p className="mt-1.5 text-[15px] leading-relaxed text-foreground/75">{t(s.text)}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Ce que tu y gagnes */}
      <section className="mx-auto mt-12 max-w-5xl px-4 md:px-6" aria-labelledby="join-perks">
        <div className="rounded-[28px] bg-secondary p-6 text-secondary-foreground md:p-10">
          <h2 id="join-perks" className="font-display text-3xl font-bold md:text-4xl">
            {t("join.perksTitle")}
          </h2>
          <div className="mt-6 grid gap-5 md:grid-cols-3">
            {PERKS.map((p) => (
              <div key={p.title}>
                <p.icon className="h-6 w-6" aria-hidden="true" />
                <h3 className="mt-3 text-lg font-bold">{t(p.title)}</h3>
                <p className="mt-1 text-[15px] leading-relaxed opacity-80">{t(p.text)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Questions fréquentes */}
      <section className="mx-auto mt-12 max-w-3xl px-4 md:px-6" aria-labelledby="join-faq">
        <h2 id="join-faq" className="font-display mb-4 text-3xl font-bold">
          {t("join.faqTitle")}
        </h2>
        <div className="divide-y divide-border rounded-[24px] bg-surface">
          {FAQ.map((f) => (
            <details key={f.q} className="group px-5 py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-semibold">
                {t(f.q)}
                <span className="text-xl text-foreground/50 transition-transform group-open:rotate-45" aria-hidden="true">
                  +
                </span>
              </summary>
              <p className="mt-2 text-[15px] leading-relaxed text-foreground/75">{t(f.a)}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Dernier appel */}
      <section className="mx-auto mt-12 max-w-3xl px-4 text-center md:px-6">
        <h2 className="font-display text-3xl font-bold">{t("join.finalTitle")}</h2>
        <div className="mt-5 flex justify-center">{cta}</div>
        <p className="mt-4 text-sm text-muted-foreground">
          <Link to="/regles" className="underline underline-offset-4">
            {t("join.rulesLink")}
          </Link>
        </p>
      </section>
    </main>
  );
}
