import type { ReactElement } from "react";
import { GuestPage } from "@/features/auth/ui/guest-page";
import { LoginForm } from "@/features/auth/ui/login-form";

export function LoginPage(): ReactElement {
  return (
    <GuestPage>
      <LoginForm />
    </GuestPage>
  );
}
