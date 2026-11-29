import { type ReactElement } from "react";
import { GuestPage } from "@/features/auth/ui/guest-page";
import { ForgotPasswordForm } from "./form";

export function ForgotPasswordPage(): ReactElement {
  return (
    <GuestPage>
      <ForgotPasswordForm />
    </GuestPage>
  );
}
