import { createMemoryHistory } from "@tanstack/react-router";
import { render, screen } from "@testing-library/react";
import type { UserEvent } from "@testing-library/user-event";
import { Layout } from "@/layout";
import { loadMessages } from "@/lib/messages";
import { createQueryClient } from "@/lib/query-client";
import { createAppRouter } from "@/router/app-router";

// The app imports each page and the language catalog lazily. Tests load them with the file, as the
// static imports did, so a test's first findBy doesn't run out of time on a module transform.
import.meta.glob("../src/pages/**/page.tsx", { eager: true });
await loadMessages("en");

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

/** Picks an action from the menu of the only row that has one. */
export async function chooseRowAction(user: UserEvent, action: string | RegExp) {
  await user.click(await screen.findByRole("button", { name: /^Actions for / }));
  await user.click(await screen.findByRole("menuitem", { name: action }));
}

/** The table row whose text matches `name`. */
export const rowOf = (name: RegExp) => screen.getByRole("row", { name });
