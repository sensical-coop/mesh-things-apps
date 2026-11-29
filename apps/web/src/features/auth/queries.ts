import { useQuery, useQueryClient } from "@tanstack/react-query";
import { authRepository } from "./repository";

export function useMeQuery() {
  return useQuery(authRepository.me());
}

export function useVerifyEmailQuery(token: string | null) {
  return useQuery({
    ...authRepository.verifyEmail({ token: token ?? "" }),
    enabled: Boolean(token),
    retry: false,
  });
}

/** Refetches the signed-in owner after its session or profile changes. */
export function useRefreshMe(): () => Promise<void> {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: authRepository.meKey() });
}
