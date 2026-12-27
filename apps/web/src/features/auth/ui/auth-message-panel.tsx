import type { LinkProps } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { AuthCard } from "@/components/auth-card";
import { AuthLink } from "@/components/auth-link";
import { StatusCopy } from "@/components/status-copy";

export function AuthMessagePanel({
  title,
  body,
  to,
  linkLabel,
}: {
  title: string;
  body: ReactElement | string;
  to: LinkProps["to"];
  linkLabel: string;
}): ReactElement {
  return (
    <AuthCard title={title} intro={<StatusCopy>{body}</StatusCopy>}>
      <AuthLink to={to}>{linkLabel}</AuthLink>
    </AuthCard>
  );
}
