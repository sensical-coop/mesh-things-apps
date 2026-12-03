import { type ReactElement } from "react";
import { GuestPage } from "@/features/auth/ui/guest-page";
import { SignupForm } from "./signup-form";

export function SignupPage(): ReactElement {
  return (
    <GuestPage>
      <SignupForm />
    </GuestPage>
  );
}
