import { type ReactElement } from "react";
import { GuestPage } from "@/features/auth/ui/guest-page";
import { ForgotPasswordForm } from "@/features/auth/ui/forgot-password-form";

export function ForgotPasswordPage(): ReactElement {
  return (
    <GuestPage>
      <ForgotPasswordForm />
    </GuestPage>
  );
}
