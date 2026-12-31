import { DEFAULT_LOCALE, localeInitScript } from "@mtt/features/locale/locale";
import type { Locale } from "@mtt/features/locale/locale";
import { useLocale } from "@mtt/features/locale/use-locale";
import { themeInitScript } from "@mtt/ui/theme";
import { createRootRoute, HeadContent, Outlet, Scripts } from "@tanstack/react-router";
import { IntlProvider } from "react-intl";
import en from "@/locales/en.json";
import es from "@/locales/es.json";
import appCss from "@/styles.css?url";

const MESSAGES: Record<Locale, Record<string, string>> = { en, es };

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Docs · Mesh Things" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      // apps/web serves the icons, at the root of the same host.
      { rel: "icon", href: "/favicon.ico", sizes: "32x32" },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
    ],
  }),
  component: RootComponent,
});

function RootComponent() {
  const [locale] = useLocale();
  return (
    <html lang={locale} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <script dangerouslySetInnerHTML={{ __html: localeInitScript }} />
        <HeadContent />
      </head>
      <body>
        <IntlProvider key={locale} locale={locale} defaultLocale={DEFAULT_LOCALE} messages={MESSAGES[locale]}>
          <Outlet />
        </IntlProvider>
        <Scripts />
      </body>
    </html>
  );
}
