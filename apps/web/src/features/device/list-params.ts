import type { DevicesListParams } from "@mtt/contracts";
import { PAGE_SIZE } from "@mtt/ui/hooks/use-table-view";
import type { TableView } from "@mtt/ui/hooks/use-table-view";
import { booleanFilter } from "@/lib/list-filter";
import type { ListFilter } from "@/lib/list-filter";

/** The API's name for each sortable column of the devices table. */
const ORDERINGS: Partial<Record<string, "name" | "last_seen">> = { device: "name", last_seen: "last_seen" };

const BOOLEAN_OPERATORS = ["is", "is_not"];

/** Each filter of the devices list: the operators the API can answer, and the request parameters one sets. */
const DEVICE_FILTERS: Record<
  string,
  { operators: ReadonlyArray<string>; params: (filter: ListFilter) => DevicesListParams }
> = {
  label: { operators: ["contains"], params: ({ values }) => ({ search: values.join("|") }) },
  mesh_id: {
    operators: ["is", "is_not", "is_any_of", "is_none_of"],
    params: ({ operator, values }) =>
      operator === "is_not" || operator === "is_none_of" ? { mesh_id__not_in: values } : { mesh_id__in: values },
  },
  is_gateway: { operators: BOOLEAN_OPERATORS, params: (filter) => ({ is_gateway: booleanFilter(filter) }) },
  is_allowed: { operators: BOOLEAN_OPERATORS, params: (filter) => ({ is_allowed: booleanFilter(filter) }) },
  has_postprocessing: {
    operators: BOOLEAN_OPERATORS,
    params: (filter) => ({ has_postprocessing: booleanFilter(filter) }),
  },
  archive_enabled: { operators: BOOLEAN_OPERATORS, params: (filter) => ({ archive_enabled: booleanFilter(filter) }) },
  telemetry_variant: {
    operators: ["has_any_of", "has_all_of", "has_none_of"],
    params: ({ operator, values }) => {
      switch (operator) {
        case "has_all_of":
          return { telemetry_variant__all: values };
        case "has_none_of":
          return { telemetry_variant__none: values };
        default:
          return { telemetry_variant: values };
      }
    },
  },
};

export const DEVICE_LIST_OPERATORS = Object.fromEntries(
  Object.entries(DEVICE_FILTERS).map(([field, { operators }]) => [field, operators]),
);

export function deviceListParams(
  filters: ReadonlyArray<ListFilter>,
  { sorting, pageIndex }: Pick<TableView, "sorting" | "pageIndex">,
): DevicesListParams & { limit: number } {
  const params: DevicesListParams & { limit: number } = { limit: PAGE_SIZE, offset: pageIndex * PAGE_SIZE };
  for (const filter of filters) {
    Object.assign(params, DEVICE_FILTERS[filter.field]?.params(filter));
  }
  const [sort] = sorting;
  const ordering = sort && ORDERINGS[sort.id];
  if (ordering) {
    params.ordering = [sort.desc ? `-${ordering}` : ordering];
  }
  return params;
}
