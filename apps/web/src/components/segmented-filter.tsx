import { cx } from "@mtt/ui/utils";
import { Tabs, TabsList, TabsTrigger } from "@mtt/ui/vendor/shadcn/tabs";
import type { ReactElement } from "react";

export type SegmentedFilterProps<T extends string> = {
  /** What it filters by, for screen readers. */
  label: string;
  options: ReadonlyArray<T>;
  optionLabels: Record<T, string>;
  /** How many rows each option shows. */
  counts?: Record<T, number>;
  value: T;
  onChange: (value: T) => void;
  /** Over a map instead of in a toolbar: a raised plate, and no way to pick an option with nothing to show. */
  floating?: boolean;
};

/** A list's one-of-a-few filter, at the end of its toolbar. What it filters by is not offered in `SmartFilterToolbar`. */
export function SegmentedFilter<T extends string>({
  label,
  options,
  optionLabels,
  counts,
  value,
  onChange,
  floating = false,
}: SegmentedFilterProps<T>): ReactElement {
  return (
    <Tabs
      className={floating ? undefined : "ms-auto"}
      value={value}
      onValueChange={(next) => {
        const option = options.find((candidate) => candidate === next);
        if (option) {
          onChange(option);
        }
      }}
    >
      <TabsList className={cx("p-1", floating ? "shadow-card" : "bg-background-tertiary-default")} aria-label={label}>
        {options.map((option) => (
          <TabsTrigger
            key={option}
            value={option}
            disabled={floating && counts?.[option] === 0}
            className="gap-1.5 px-3 py-1"
          >
            {optionLabels[option]}
            {counts ? (
              <span className={cx("tabular-nums", floating ? "text-text-tertiary" : "text-text-secondary")}>
                {counts[option]}
              </span>
            ) : null}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}
