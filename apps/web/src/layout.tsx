import { getLocale, LOCALE_EVENT } from "@mtt/features/locale/locale";
import type { Locale } from "@mtt/features/locale/locale";
import { useLocale } from "@mtt/features/locale/use-locale";
import { TooltipProvider } from "@mtt/ui/vendor/shadcn/tooltip";
import { QueryClientProvider } from "@tanstack/react-query";
import type { QueryClient } from "@tanstack/react-query";
import { RouterProvider } from "@tanstack/react-router";
import type { AnyRouter } from "@tanstack/react-router";
import { Suspense, useDeferredValue } from "react";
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
  // Deferred: the page stays as it was until the other language has downloaded, instead of going blank.
  const locale = useDeferredValue(useLocale()[0]);
  return (
    <QueryClientProvider client={queryClient}>
      {/* Blank until the first language's catalog arrives. */}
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
