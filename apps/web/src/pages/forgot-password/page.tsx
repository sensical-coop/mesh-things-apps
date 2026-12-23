import type { ReactElement } from "react";
import { ForgotPasswordForm } from "@/features/auth/ui/forgot-password-form";
import { GuestPage } from "@/features/auth/ui/guest-page";

export function ForgotPasswordPage(): ReactElement {
  return (
    <GuestPage>
      <ForgotPasswordForm />
    </GuestPage>
  );
}
