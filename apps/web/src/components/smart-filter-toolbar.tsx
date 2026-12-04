import type { ReactNode } from "react";
import { Button } from "@mtt/ui/components/base/buttons/button";
import { RiFilter3Line } from "@remixicon/react";
import { Filters } from "@mtt/ui/components/reui/filters/filters";
import { resolveFilterLabels } from "@mtt/ui/components/reui/filters/filters-i18n";
import type { FilterOperatorLabels } from "@mtt/ui/components/reui/filters/filters-operators";
import type { FilterLabels } from "@mtt/ui/components/reui/filters/filters-types";
import type { SmartFilters } from "@/hooks/use-smart-filters";

export function SmartFilterToolbar({
  filters,
  labels: labelsProp,
  operatorLabels,
}: {
  filters: SmartFilters;
  labels?: Partial<FilterLabels>;
  operatorLabels?: FilterOperatorLabels;
}): ReactNode {
  const labels = resolveFilterLabels(labelsProp);
  return (
    <div className="flex flex-wrap items-start gap-2">
      <Filters
        fields={filters.fields}
        query={filters.query}
        onQueryChange={filters.onChange}
        size="default"
        showClear
        labels={labels}
        operatorLabels={operatorLabels}
        trigger={
          <Button type="button" variant="secondary" size="xs" leadingIcon={RiFilter3Line}>
            {labels.addFilter}
          </Button>
        }
      />
    </div>
  );
}
