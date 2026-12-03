import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useRefreshMe } from "@/features/auth/queries";
import { authRepository } from "@/features/auth/repository";
import { routes } from "@/router";

/** Creates the account and moves on to the verify-email page. */
export function useSignup() {
  const refreshMe = useRefreshMe();
  const navigate = useNavigate();
  return useMutation({
    ...authRepository.signup(),
    // Signup signs the new owner in with a session cookie; the api_key in the
    // response is for scripts and is not kept.
    onSuccess: async () => {
      await refreshMe();
      await navigate({ to: routes.verifyPending });
    },
  });
}
