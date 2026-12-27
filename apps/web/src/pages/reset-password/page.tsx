import { parseAsString, useQueryState } from "nuqs";
import type { ReactElement } from "react";
import { AuthShell } from "@/components/auth-shell";
import { ResetPasswordForm } from "@/features/auth/ui/reset-password-form";

export function ResetPasswordPage(): ReactElement {
  const [token] = useQueryState("token", parseAsString);

  return (
    <AuthShell>
      <ResetPasswordForm token={token} />
    </AuthShell>
  );
}
