import { Avatar, AvatarFallback } from "@mtt/ui/vendor/shadcn/avatar";
import type { ReactElement } from "react";

function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  return ((words[0]?.[0] ?? "") + (words.length > 1 ? (words.at(-1)?.[0] ?? "") : "")).toUpperCase();
}

/** An owner's initials; empty until the name is known. The name itself always stands next to it. */
export function OwnerAvatar({ name, size }: { name: string; size?: "lg" }): ReactElement {
  return (
    <Avatar size={size} aria-hidden>
      <AvatarFallback className="bg-background-tertiary-default text-caption-1-medium text-text-primary">
        {initials(name)}
      </AvatarFallback>
    </Avatar>
  );
}
