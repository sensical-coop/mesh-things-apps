import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { authRepository } from "@/features/auth/repository";
import { routes } from "@/router";

/** Ends the session, drops every cached read, and returns to the sign-in page. */
export function useLogout() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  return useMutation({
    ...authRepository.logout(),
    onSuccess: async () => {
      queryClient.clear();
      await navigate({ to: routes.login });
    },
  });
}
