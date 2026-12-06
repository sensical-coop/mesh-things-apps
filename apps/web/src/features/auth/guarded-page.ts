import type { OwnerProfile } from "@mtt/contracts";
import { lazyRouteComponent } from "@tanstack/react-router";
import type { AsyncRouteComponent } from "@tanstack/react-router";
import { createElement } from "react";

// Lazy like the page: its `useMe` pulls in the API client, which the first paint of a public page doesn't need.
const RequireRole = lazyRouteComponent(() => import("./ui/require-role"), "RequireRole");

/**
 * The route component of a lazy page only some roles open. Its `preload` fetches the guard and the
 * page together, so the router still fetches both when a link is hovered; a bare wrapper would hide it.
 */
export function guardedPage(allow: (me: OwnerProfile) => boolean, Page: AsyncRouteComponent<object>) {
  // oxlint-disable-next-line react/no-children-prop -- createElement's types only see a required `children` among the props.
  return Object.assign(() => createElement(RequireRole, { allow, children: createElement(Page) }), {
    preload: async () => {
      await Promise.all([RequireRole.preload?.(), Page.preload?.()]);
    },
  });
}
