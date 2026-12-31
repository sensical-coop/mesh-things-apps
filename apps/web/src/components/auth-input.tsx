import { Input } from "@mtt/ui/vendor/shadcn/input";
import type { ComponentProps, ReactElement } from "react";

/** The console's input, as tall as a finger and on the page's background so it stands out from the plate. */
export function AuthInput(props: Omit<ComponentProps<typeof Input>, "className">): ReactElement {
  return <Input {...props} className="h-11 bg-background-full" />;
}
