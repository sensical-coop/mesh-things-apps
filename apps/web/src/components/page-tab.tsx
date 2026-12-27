import { TabsContent } from "@mtt/ui/vendor/beui/tabs";
import type { ComponentProps, ReactElement } from "react";

/** A detail page's tab panel: `changeTab` finds it by the attribute to slide it. */
export function PageTab(props: ComponentProps<typeof TabsContent>): ReactElement {
  return <TabsContent data-page-tab {...props} />;
}
