import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { TooltipProvider } from "@mtt/ui/components/ui/tooltip";
import { AppProviders } from "./app-providers";
import { Layout } from "./layout";
import { authRepository } from "@/features/auth/repository";
import { router } from "@/router/app-router";
import { readApiError } from "@/lib/api-errors";
import "./styles.css";

// csrftoken cookie for a returning user with valid session
void authRepository.csrf().catch(() => {});

const queryClient = new QueryClient({
  // Data a page just loaded counts as fresh for a while, so moving between pages, or
  // back to the tab, doesn't refetch it. Mutations still invalidate what they change.
  // A 4xx is about the request itself (signed out, forbidden, not found, rate limited):
  // asking again won't change it, and a 429 retry only spends more of the limit.
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: (failureCount, error) => {
        const { status } = readApiError(error);
        const clientError = status !== undefined && status >= 400 && status < 500;
        return !clientError && failureCount < 3;
      },
    },
  },
  queryCache: new QueryCache({
    // A 401 is how a signed-out visitor's session check answers, not a failure.
    onError: (error, query) => {
      if (readApiError(error).status === 401) return;
      console.error(`Query failed: ${JSON.stringify(query.queryKey)}`, error);
    },
  }),
  mutationCache: new MutationCache({
    onError: (error, _variables, _context, mutation) =>
      console.error(`Mutation failed: ${mutation.options.mutationKey?.join("/") ?? "unnamed"}`, error),
  }),
});
const root = document.getElementById("root");
if (!root) throw new Error("missing #root");

createRoot(root).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <AppProviders>
        <TooltipProvider>
          <Layout router={router} />
        </TooltipProvider>
      </AppProviders>
    </QueryClientProvider>
  </StrictMode>,
);
