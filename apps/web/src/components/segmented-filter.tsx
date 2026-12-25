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
};

/** A list's one-of-a-few filter, at the end of its toolbar. What it filters by is not offered in `SmartFilterToolbar`. */
export function SegmentedFilter<T extends string>({
  label,
  options,
  optionLabels,
  counts,
  value,
  onChange,
}: SegmentedFilterProps<T>): ReactElement {
  return (
    <Tabs
      className="ms-auto"
      value={value}
      onValueChange={(next) => {
        const option = options.find((candidate) => candidate === next);
        if (option) {
          onChange(option);
        }
      }}
    >
      <TabsList className="bg-background-tertiary-default p-1" aria-label={label}>
        {options.map((option) => (
          <TabsTrigger key={option} value={option} className="gap-1.5 px-3 py-1">
            {optionLabels[option]}
            {counts ? <span className="text-text-secondary tabular-nums">{counts[option]}</span> : null}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}
