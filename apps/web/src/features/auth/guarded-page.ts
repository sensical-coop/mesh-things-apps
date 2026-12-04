import type { OwnerProfile } from "@mtt/contracts";
import { type AsyncRouteComponent, lazyRouteComponent } from "@tanstack/react-router";
import { createElement } from "react";

// Lazy like the page: its `useMe` pulls in the API client, which the first paint of a public page doesn't need.
const RequireRole = lazyRouteComponent(() => import("./ui/require-role"), "RequireRole");

/**
 * The route component of a lazy page only some roles open. Its `preload` fetches the guard and the
 * page together, so the router still fetches both when a link is hovered; a bare wrapper would hide it.
 */
export function guardedPage(allow: (me: OwnerProfile) => boolean, Page: AsyncRouteComponent<object>) {
  return Object.assign(() => createElement(RequireRole, { allow, children: createElement(Page) }), {
    preload: async () => {
      await Promise.all([RequireRole.preload?.(), Page.preload?.()]);
    },
  });
}
