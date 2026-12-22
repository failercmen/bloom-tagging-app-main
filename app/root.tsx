import {
  isRouteErrorResponse,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
} from "react-router";

import type { Route } from "./+types/root";
import { useAuthReady } from "~/lib/auth";
import { I18nProvider, useI18n } from "~/lib/i18n";
import "./app.css";

export const links: Route.LinksFunction = () => [
  { rel: "preconnect", href: "https://fonts.googleapis.com" },
  {
    rel: "preconnect",
    href: "https://fonts.gstatic.com",
    crossOrigin: "anonymous",
  },
  {
    rel: "stylesheet",
    href: "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:ital,wght@0,400..800;1,400..800&display=swap",
  },
];

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="it" data-theme="bloom">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <Meta />
        <Links />
      </head>
      <body className="min-h-screen font-sans">
        <I18nProvider>{children}</I18nProvider>
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  const ready = useAuthReady();
  if (!ready) return null;
  return <Outlet />;
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  return (
    <I18nProvider>
      <ErrorBody error={error} />
    </I18nProvider>
  );
}

function ErrorBody({ error }: { error: Route.ErrorBoundaryProps["error"] }) {
  const { t } = useI18n();
  let message = t("error.title");
  let details = t("error.generic");
  let stack: string | undefined;

  if (isRouteErrorResponse(error)) {
    message = error.status === 404 ? "404" : t("error.title");
    details =
      error.status === 404 ? t("error.notFound") : error.statusText || details;
  } else if (import.meta.env.DEV && error && error instanceof Error) {
    details = error.message;
    stack = error.stack;
  }

  return (
    <main className="page">
      <div className="card bg-base-100 shadow">
        <div className="card-body">
          <h1 className="card-title">{message}</h1>
          <p>{details}</p>
          {stack && (
            <pre className="overflow-x-auto rounded-box bg-base-200 p-4 text-sm">
              <code>{stack}</code>
            </pre>
          )}
        </div>
      </div>
    </main>
  );
}
