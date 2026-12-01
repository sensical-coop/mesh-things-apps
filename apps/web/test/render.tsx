import { createMemoryHistory } from "@tanstack/react-router";
import { render } from "@testing-library/react";
import { Layout } from "@/layout";
import { createQueryClient } from "@/lib/query-client";
import { createAppRouter } from "@/router/app-router";

/**
 * Renders the whole app at `path`, in English (jsdom's navigator), with React Query not
 * retrying. HTTP goes to the MSW `server`: declare the routes the page calls. Wait with
 * `findBy*`, routes load async.
 */
export function renderApp(path: string) {
  const client = createQueryClient();
  client.setDefaultOptions({
    queries: { ...client.getDefaultOptions().queries, retry: false },
  });
  const router = createAppRouter(createMemoryHistory({ initialEntries: [path] }));
  const result = render(<Layout router={router} queryClient={client} />);
  return { ...result, client, router };
}
