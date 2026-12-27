import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { Filters } from "@mtt/ui/vendor/reui/filters/filters";
import { resolveFilterLabels } from "@mtt/ui/vendor/reui/filters/filters-i18n";
import { RiFilter3Line } from "@remixicon/react";
import type { ReactNode } from "react";
import type { SmartFilters } from "@/hooks/use-smart-filters";
import { useTranslatedFilterLabels } from "@/hooks/use-translated-filter-labels";
import { useTranslatedFilterOperatorLabels } from "@/hooks/use-translated-filter-operator-labels";

export function SmartFilterToolbar({ filters }: { filters: SmartFilters }): ReactNode {
  const labels = resolveFilterLabels(useTranslatedFilterLabels());
  const operatorLabels = useTranslatedFilterOperatorLabels();
  return (
    <div className="flex min-w-0 flex-wrap items-start gap-2">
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
