import { Avatar, AvatarFallback } from "@mtt/ui/vendor/shadcn/avatar";
import type { ReactElement } from "react";

function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  return ((words[0]?.[0] ?? "") + (words.length > 1 ? (words.at(-1)?.[0] ?? "") : "")).toUpperCase();
}

/** An owner's initials; empty until the name is known. Whatever holds it says the name or what it opens. */
export function OwnerAvatar({ name, size }: { name: string; size?: "lg" }): ReactElement {
  return (
    <Avatar className={size === "lg" ? "size-16" : undefined} aria-hidden>
      <AvatarFallback className="bg-background-tertiary-default text-text-primary">
        <span className={size === "lg" ? "text-title-2-medium" : "text-caption-1-medium"}>{initials(name)}</span>
      </AvatarFallback>
    </Avatar>
  );
}
