import type { OwnerProfile } from "@mtt/contracts";
import type { AsyncRouteComponent } from "@tanstack/react-router";
import { createElement } from "react";
import { RequireRole } from "./ui/require-role";

/**
 * The route component of a lazy page only some roles open. It keeps the page's `preload`, so the
 * router still fetches the chunk when a link is hovered; a bare wrapper would hide it.
 */
export function guardedPage(allow: (me: OwnerProfile) => boolean, Page: AsyncRouteComponent<object>) {
  return Object.assign(() => createElement(RequireRole, { allow, children: createElement(Page) }), { preload: Page.preload });
}
