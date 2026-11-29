import { type ReactElement } from "react";
import { GuestPage } from "@/features/auth/ui/guest-page";
import { LoginForm } from "./form";

export function LoginPage(): ReactElement {
  return (
    <GuestPage>
      <LoginForm />
    </GuestPage>
  );
}
