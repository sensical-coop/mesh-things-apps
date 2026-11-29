import { type ReactElement } from "react";
import { GuestPage } from "@/features/auth/ui/guest-page";
import { SignupForm } from "@/features/auth/ui/signup-form";

export function SignupPage(): ReactElement {
  return (
    <GuestPage>
      <SignupForm />
    </GuestPage>
  );
}
