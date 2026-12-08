import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useLocation,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { captureAttribution, getTrackingConsent, loadGtm, setTrackingConsent, track } from "../lib/tracking";
import { PRIVACY_URL } from "../lib/privacy";
import { reportLovableError } from "../lib/lovable-error-reporting";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    // Replace these placeholders with the app's name and description when first building the app.
    // Each content route, / included, must still set its own head(). Never add og:image or
    // twitter:image here: every page without its own would inherit the root's preview image.
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "CliniMind" },
      { name: "description", content: "Organize seus estudos de medicina com a CliniMind." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", type: "image/png", href: "/favicon.png" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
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
  const location = useLocation();
  const [consent, setConsent] = useState<boolean | null>(null);
  const [showPreferences, setShowPreferences] = useState(false);

  useEffect(() => {
    const saved = getTrackingConsent();
    setConsent(saved);
    setShowPreferences(saved === null);
  }, []);

  useEffect(() => {
    if (consent !== true) return;
    captureAttribution(location.pathname.startsWith("/quiz") ? "quiz_direto" : "lp_primeiro");
    loadGtm();
    track("page_view", { page_path: location.pathname });
  }, [consent, location.pathname]);

  function chooseTracking(accepted: boolean) {
    setTrackingConsent(accepted);
    if (!accepted && consent === true) {
      // Reload to unload the container and tags that were already running.
      window.location.reload();
      return;
    }
    setConsent(accepted);
    setShowPreferences(false);
  }

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <Outlet />
      <div className="bg-background px-4 py-3 text-center">
        <button type="button" className="text-sm text-muted-foreground underline underline-offset-2" onClick={() => setShowPreferences(true)}>
          Preferências de privacidade
        </button>
      </div>
      {showPreferences && (
        <aside aria-labelledby="tracking-preferences-title" className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-background p-4 shadow-lg">
          <div className="mx-auto flex max-w-5xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 id="tracking-preferences-title" className="font-semibold">Preferências de privacidade</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Com sua autorização, usamos ferramentas de análise e publicidade para medir visitas e campanhas.{" "}
                <a href={PRIVACY_URL} className="underline underline-offset-2">Política de privacidade</a>
              </p>
            </div>
            <div className="flex flex-wrap gap-2 sm:shrink-0">
              <button type="button" className="rounded-md border border-input px-4 py-2 text-sm font-medium" onClick={() => chooseTracking(false)}>
                Recusar
              </button>
              <button type="button" className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground" onClick={() => chooseTracking(true)}>
                Aceitar
              </button>
            </div>
          </div>
        </aside>
      )}
    </QueryClientProvider>
  );
}
