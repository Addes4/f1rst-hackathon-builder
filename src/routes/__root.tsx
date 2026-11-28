import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { MentorProvider } from "../lib/mentor-store";

const NAV_ITEMS = [
  { to: "/", label: "AI-matchning" },
  { to: "/profiler", label: "Profiler" },
  { to: "/program", label: "Program" },
  { to: "/assistent", label: "Samtalsassistent" },
  { to: "/feedback", label: "Feedback" },
  { to: "/bokning", label: "Bokning" },
] as const;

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
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "F1RST Mentor – AI-baserat mentorskapsprogram" },
      {
        name: "description",
        content:
          "AI-driven mentorskapsplattform för F1RST med anonym matchning, personliga mentorskapsprogram, samtalsassistent och smart bokning.",
      },
      { property: "og:title", content: "F1RST Mentor – AI-baserat mentorskapsprogram" },
      {
        property: "og:description",
        content:
          "AI-driven mentorskapsplattform för F1RST med anonym matchning, personliga mentorskapsprogram, samtalsassistent och smart bokning.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:ital,wght@0,400;0,700;1,400&family=DM+Sans:wght@500;700&display=swap",
      },
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.ico", type: "image/x-icon" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="sv">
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
      <MentorProvider>
        <div className="min-h-screen bg-background text-foreground">
          <a href="#huvudinnehall" className="skip-link">
            Hoppa till huvudinnehåll
          </a>
          <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur-sm">
            <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
              <Link
                to="/"
                className="inline-flex items-baseline gap-2.5 text-xl font-bold tracking-tight text-foreground"
              >
                <span>F1RST Mentor</span>
                <span className="text-sm font-normal text-muted-foreground">AI-plattform</span>
              </Link>
              <nav aria-label="Huvudmeny" className="-mx-1 flex flex-wrap gap-1.5">
                {NAV_ITEMS.map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    activeOptions={{ exact: item.to === "/" }}
                    activeProps={{
                      "aria-current": "page",
                      className:
                        "rounded-lg bg-primary px-3.5 py-2 text-base font-bold text-primary-foreground",
                    }}
                    inactiveProps={{
                      className:
                        "rounded-lg px-3.5 py-2 text-base font-medium text-foreground transition-colors hover:bg-secondary",
                    }}
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>
            </div>
          </header>
          <main id="huvudinnehall" className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
            <Outlet />
          </main>
        </div>
      </MentorProvider>
    </QueryClientProvider>
  );
}
