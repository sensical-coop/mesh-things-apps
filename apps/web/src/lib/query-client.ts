import { playSound } from "@mtt/ui/sound";
import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { readApiError } from "@/lib/api-errors";

/** The app's React Query cache. Tests build theirs here too, so they run under the same policy. */
export function createQueryClient(): QueryClient {
  const queryClient: QueryClient = new QueryClient({
    // Data a page just loaded counts as fresh for a while, so moving between pages, or
    // back to the tab, doesn't refetch it. A 4xx is about the request itself (signed out,
    // forbidden, not found, rate limited): asking again won't change it, and a 429 retry
    // only spends more of the limit.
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
        if (readApiError(error).status === 401) {
          return;
        }
        console.error(`Query failed: ${JSON.stringify(query.queryKey)}`, error);
      },
    }),
    mutationCache: new MutationCache({
      onError: (error, _variables, _context, mutation) => {
        console.error(`Mutation failed: ${mutation.options.mutationKey?.join("/") ?? "unnamed"}`, error);
        playSound("error");
      },
      // Orval names every DELETE this way: ["meshesDestroy"].
      onSuccess: (_data, _variables, _context, mutation) => {
        if (String(mutation.options.mutationKey?.[0]).endsWith("Destroy")) {
          playSound("delete");
        }
      },
      // A write can change any read on screen (a mesh's protocol flags every device), so each
      // successful one refetches them all. It runs after the mutation's own onSuccess, so a
      // delete has already left its record's page and doesn't refetch the record into a 404.
      onSettled: (_data, error) => (error ? undefined : queryClient.invalidateQueries()),
    }),
  });
  return queryClient;
}
