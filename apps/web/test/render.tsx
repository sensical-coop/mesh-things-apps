import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createMemoryHistory } from "@tanstack/react-router";
import { render } from "@testing-library/react";
import { IntlProvider } from "react-intl";
import { TooltipProvider } from "@mtt/ui/components/ui/tooltip";
import { Layout } from "@/layout";
import { MESSAGES } from "@/lib/messages";
import { createAppRouter } from "@/router/app-router";

/**
 * Renders the whole app at `path`, in English, with React Query not retrying. HTTP goes to
 * the MSW `server`: declare the routes the page calls. Wait with `findBy*`, routes load async.
 */
export function renderApp(path: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  const router = createAppRouter(createMemoryHistory({ initialEntries: [path] }));
  const result = render(
    <QueryClientProvider client={client}>
      <IntlProvider locale="en" defaultLocale="en" messages={MESSAGES.en}>
        <TooltipProvider>
          <Layout router={router} />
        </TooltipProvider>
      </IntlProvider>
    </QueryClientProvider>,
  );
  return { ...result, client, router };
}
