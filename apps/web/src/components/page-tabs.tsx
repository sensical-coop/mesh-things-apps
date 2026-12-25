import { Tabs, TabsList, TabsTrigger } from "@mtt/ui/vendor/beui/tabs";
import type { RemixiconComponentType } from "@remixicon/react";
import type { ReactElement, ReactNode } from "react";
import { useIntl } from "react-intl";
import { changeTab } from "@/lib/page-transition";

export type PageTabsProps<T extends string> = {
  tabs: ReadonlyArray<{ value: T; label: string; icon: RemixiconComponentType }>;
  value: T;
  onChange: (value: T) => void;
  /** One `TabsContent` per tab. */
  children: ReactNode;
};

/** A detail page's tabs: the icon opens on the selected one, and the panel slides towards the tab picked. */
export function PageTabs<T extends string>({ tabs, value, onChange, children }: PageTabsProps<T>): ReactElement {
  const { formatMessage } = useIntl();

  return (
    <Tabs
      icons="selected"
      value={value}
      onValueChange={(next) => {
        if (next !== value) {
          changeTab(
            tabs.map((tab) => tab.value),
            value,
            next,
            () => onChange(next),
          );
        }
      }}
      labels={{
        scrollLeft: formatMessage({ id: "common.tabs.scrollLeft", defaultMessage: "Scroll tabs left" }),
        scrollRight: formatMessage({ id: "common.tabs.scrollRight", defaultMessage: "Scroll tabs right" }),
      }}
    >
      <TabsList className="gap-0 p-0">
        {tabs.map(({ value: tab, label, icon: Icon }) => (
          <TabsTrigger
            key={tab}
            value={tab}
            icon={<Icon className="size-4 shrink-0" />}
            className="px-2 text-body-medium @md/page:px-4"
          >
            {label}
          </TabsTrigger>
        ))}
      </TabsList>
      {children}
    </Tabs>
  );
}
