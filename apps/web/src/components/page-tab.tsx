import { TabsTrigger } from "@mtt/ui/vendor/shadcn/tabs";
import type { RemixiconComponentType } from "@remixicon/react";
import type { ReactElement, ReactNode } from "react";

/** One of a detail page's tabs. On a phone the icon gives way, so the labels stay on one line. */
export function PageTab({
  value,
  icon: Icon,
  children,
}: {
  value: string;
  icon: RemixiconComponentType;
  children: ReactNode;
}): ReactElement {
  return (
    <TabsTrigger value={value} className="gap-1.5 px-2 py-1.5 text-body-medium @md/page:px-4">
      <Icon className="hidden size-4 shrink-0 @md/page:block" aria-hidden />
      {children}
    </TabsTrigger>
  );
}
