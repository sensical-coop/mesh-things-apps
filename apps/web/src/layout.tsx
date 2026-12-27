import { getLocale, LOCALE_EVENT } from "@mtt/features/locale/locale";
import type { Locale } from "@mtt/features/locale/locale";
import { useLocale } from "@mtt/features/locale/use-locale";
import { TooltipProvider } from "@mtt/ui/vendor/shadcn/tooltip";
import { QueryClientProvider } from "@tanstack/react-query";
import type { QueryClient } from "@tanstack/react-query";
import { lazyRouteComponent, RouterProvider } from "@tanstack/react-router";
import type { AnyRouter } from "@tanstack/react-router";
import { Suspense } from "react";
import type { ReactElement } from "react";
import { z } from "zod";
import { en, es } from "zod/locales";
import { LocaleProvider } from "@/components/locale-provider";

const ZOD_LOCALE_PACKS: Record<Locale, typeof en> = { en, es };

// Registered before React subscribes to the locale, so zod's messages are switched before children render with it.
function applyZodLocale(): void {
  z.config(ZOD_LOCALE_PACKS[getLocale()]());
}
applyZodLocale();
globalThis.addEventListener(LOCALE_EVENT, applyZodLocale);

/** The whole app: cache, language, tooltips and the router. Tests render it too. */
export function Layout({ router, queryClient }: { router: AnyRouter; queryClient: QueryClient }): ReactElement {
  const [locale] = useLocale();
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
