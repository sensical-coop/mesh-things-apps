import { cx } from "@mtt/ui/utils/cx";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@mtt/ui/vendor/shadcn/tabs";
import type { ReactElement, ReactNode } from "react";

const TOPOLOGY_PANELS = ["traceroutes", "longest", "relays"] as const;
export type TopologyPanel = (typeof TOPOLOGY_PANELS)[number];

/** The lists that explain the links map, one at a time beside it. */
export function TopologySidePanel({
  value,
  onValueChange,
  panels,
  className,
}: {
  value: TopologyPanel;
  onValueChange: (value: TopologyPanel) => void;
  panels: Record<TopologyPanel, { label: string; content: ReactNode }>;
  className?: string;
}): ReactElement {
  return (
    <Tabs
      className={cx("flex min-h-0 min-w-0 flex-col gap-3", className)}
      value={value}
      onValueChange={(next) => {
        if ((TOPOLOGY_PANELS as ReadonlyArray<string>).includes(next as string)) {
          onValueChange(next as TopologyPanel);
        }
      }}
    >
      <TabsList className="w-full p-1">
        {TOPOLOGY_PANELS.map((panel) => (
          <TabsTrigger key={panel} value={panel} className="flex-1 px-2 py-1 text-body-2-medium">
            {panels[panel].label}
          </TabsTrigger>
        ))}
      </TabsList>
      {TOPOLOGY_PANELS.map((panel) => (
        <TabsContent key={panel} value={panel} className="-mx-3.5 min-h-0 flex-1 overflow-y-auto px-3.5">
          {panels[panel].content}
        </TabsContent>
      ))}
    </Tabs>
  );
}
