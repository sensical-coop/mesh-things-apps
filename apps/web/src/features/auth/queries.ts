import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { authRepository } from "./repository";

export function useMeQuery() {
  return useQuery(authRepository.me());
}

export type SessionState = "loading" | "guest" | "unverified" | "active";

/** An unverified owner is signed in too, but only the verify-pending page is theirs; stale data after a failed refetch is no session. */
export function sessionState(me: {
  isSuccess: boolean;
  isPending: boolean;
  data?: { is_active: boolean };
}): SessionState {
  if (me.isSuccess) {
    return me.data?.is_active ? "active" : "unverified";
  }
  return me.isPending ? "loading" : "guest";
}

export function useSession() {
  const me = useMeQuery();
  return { me, state: sessionState(me) };
}

export function useVerifyEmailQuery(token: string | null) {
  return useQuery({
    ...authRepository.verifyEmail({ token: token ?? "" }),
    enabled: Boolean(token),
    retry: false,
  });
}

export function useRefreshMe(): () => Promise<void> {
  const queryClient = useQueryClient();
  return useCallback(() => queryClient.invalidateQueries({ queryKey: authRepository.meKey() }), [queryClient]);
}
