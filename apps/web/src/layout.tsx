import { TooltipProvider } from "@mtt/ui/components/ui/tooltip";
import { useLocale } from "@mtt/features/locale/use-locale";
import { type Locale } from "@mtt/features/locale/locale";
import { type QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { type AnyRouter, lazyRouteComponent, RouterProvider } from "@tanstack/react-router";
import { type ReactElement, Suspense } from "react";
import { z } from "zod";
import { en, es } from "zod/locales";
import { LocaleProvider } from "@/components/locale-provider";

const ZOD_LOCALE_PACKS: Record<Locale, typeof en> = { en, es };

/** The whole app: cache, language, tooltips and the router. Tests render it too. */
export function Layout({ router, queryClient }: { router: AnyRouter; queryClient: QueryClient }): ReactElement {
  const [locale] = useLocale();
  z.config(ZOD_LOCALE_PACKS[locale]());
  return (
    <QueryClientProvider client={queryClient}>
      {/* Blank until the language's catalog arrives: on first load, and once after switching language. */}
      <Suspense fallback={null}>
        <LocaleProvider locale={locale}>
          <TooltipProvider>
            <RouterProvider router={router} />
          </TooltipProvider>
        </LocaleProvider>
      </Suspense>
    </QueryClientProvider>
  );
}

/**
 * The console route's component: `ConsoleShell` in its own chunk, fetched with the first console page
 * (or when a console link is hovered). Public pages paint without the rail or the API client.
 */
export const Shell = lazyRouteComponent(() => import("@/components/console-shell"), "ConsoleShell");
