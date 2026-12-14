import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { captureError } from "../lib/sentry";
import { AuthProvider } from "../lib/auth-context";
import { LanguageProvider, useTranslation } from "../lib/i18n";
import { Header } from "../components/Header";
import { Footer } from "../components/Footer";
import { CookieConsent } from "../components/CookieConsent";
import { InAppBrowserBanner } from "../components/InAppBrowserBanner";
import { Toaster } from "../components/ui/sonner";
import { OfflineBanner } from "../components/OfflineBanner";
import { AnalyticsTracker } from "../components/AnalyticsTracker";
import { TwoFactorGate } from "../components/TwoFactor";
import { TermsGate } from "../components/TermsGate";
import { AccountCheckGate } from "../components/AccountCheckGate";
import { NavProgress } from "../components/NavProgress";
import { AuthPromptHost } from "../components/AuthPrompt";
import { SuspendedGate } from "../components/SuspendedGate";
import { SITE_NAME, DEFAULT_OG_IMAGE } from "../lib/site";
import { CollectionPickerProvider } from "../components/vitrine/CollectionPicker";
import { InterestsDialog } from "../components/vitrine/InterestsDialog";

import { BRAND_COMPACT } from "@/lib/site";
function NotFoundComponent() {
  // La barre du haut et le pied de page viennent déjà de la mise en page commune (RootComponent)
  const { t } = useTranslation();
  return (
    <main className="flex min-h-[60vh] items-center justify-center px-4">
      <div className="max-w-md text-center">
        <h1 className="font-display text-7xl font-bold text-foreground">404</h1>
        <p className="mt-4 text-foreground/70">{t("root.notFoundTitle")}</p>
        <div className="mt-6">
          <Link to="/" className="inline-flex items-center justify-center rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-brand-foreground hover:bg-brand/90">
            {t("root.backHome")}
          </Link>
        </div>
      </div>
    </main>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
    captureError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold">Une erreur est survenue</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Quelque chose s'est mal passé. Réessaie ou retourne à l'accueil.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => { router.invalidate(); reset(); }}
            className="rounded-md bg-brand px-4 py-2 text-sm font-medium text-brand-foreground hover:bg-brand/90"
          >
            Réessayer
          </button>
          <a href="/" className="rounded-md border border-input px-4 py-2 text-sm">
            Accueil
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { name: "theme-color", content: "#E3D0B5" },
      { title: `${BRAND_COMPACT} — Le look de tes créateurs, pièce par pièce` },
      { name: "description", content: "Retrouve chaque tenue de tes créateurs TikTok et Instagram préférés, avec le lien de chaque vêtement. Streetwear, old money, Y2K…" },
      { property: "og:site_name", content: SITE_NAME },
      { property: "og:locale", content: "fr_FR" },
      { property: "og:type", content: "website" },
      { property: "og:title", content: `${BRAND_COMPACT} — Le look de tes créateurs, pièce par pièce` },
      { property: "og:description", content: "Chaque tenue de tes créateurs préférés, avec le lien de chaque vêtement." },
      { property: "og:image", content: DEFAULT_OG_IMAGE },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "preload", href: "/fonts/inter-latin-wght-normal.woff2", as: "font", type: "font/woff2", crossOrigin: "anonymous" },
      { rel: "preload", href: "/fonts/fraunces-latin-opsz-normal.woff2", as: "font", type: "font/woff2", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: appCss },
      { rel: "icon", type: "image/png", href: "/favicon.png" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="fr">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  return (
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <AuthProvider>
          <CollectionPickerProvider>
            <InAppBrowserBanner />
            <Header />
            <NavProgress />
            <Outlet />
            <Footer />
            <CookieConsent />
            <OfflineBanner />
            <AnalyticsTracker />
            <TwoFactorGate />
            <TermsGate />
            <AccountCheckGate />
            <AuthPromptHost />
            <SuspendedGate />
            <InterestsDialog />
            <Toaster />
          </CollectionPickerProvider>
        </AuthProvider>
      </LanguageProvider>
    </QueryClientProvider>
  );
}
