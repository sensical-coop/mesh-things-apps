import type { DevicesListParams } from "@mtt/contracts";
import { PAGE_SIZE } from "@mtt/ui/hooks/use-table-view";
import type { TableView } from "@mtt/ui/hooks/use-table-view";
import { booleanFilter } from "@/lib/list-filter";
import type { ListFilter } from "@/lib/list-filter";

/** The API's name for each sortable column of the devices table. */
const ORDERINGS: Partial<Record<string, "name" | "last_seen">> = { device: "name", last_seen: "last_seen" };

const BOOLEAN_OPERATORS = ["is", "is_not"];

/** The operators the API can answer for each filter of the devices list. */
export const DEVICE_LIST_OPERATORS: Partial<Record<string, ReadonlyArray<string>>> = {
  label: ["contains"],
  mesh_id: ["is", "is_not", "is_any_of", "is_none_of"],
  is_gateway: BOOLEAN_OPERATORS,
  is_allowed: BOOLEAN_OPERATORS,
  has_postprocessing: BOOLEAN_OPERATORS,
  archive_enabled: BOOLEAN_OPERATORS,
  telemetry_variant: ["has_any_of", "has_all_of", "has_none_of"],
};

function filterParams(filter: ListFilter): DevicesListParams {
  const { field, operator, values } = filter;
  switch (field) {
    case "label":
      return { search: values.join("|") };
    case "mesh_id":
      return operator === "is_not" || operator === "is_none_of" ? { mesh_id__not_in: values } : { mesh_id__in: values };
    case "telemetry_variant":
      switch (operator) {
        case "has_all_of":
          return { telemetry_variant__all: values };
        case "has_none_of":
          return { telemetry_variant__none: values };
        default:
          return { telemetry_variant: values };
      }
    case "is_gateway":
    case "is_allowed":
    case "has_postprocessing":
    case "archive_enabled":
      return { [field]: booleanFilter(filter) };
    default:
      return {};
  }
}

/** The request for one page of the devices table, from its filters, sort and page. */
export function deviceListParams(
  filters: ReadonlyArray<ListFilter>,
  { sorting, pageIndex }: Pick<TableView, "sorting" | "pageIndex">,
): DevicesListParams & { limit: number } {
  const params: DevicesListParams & { limit: number } = { limit: PAGE_SIZE, offset: pageIndex * PAGE_SIZE };
  for (const filter of filters) {
    Object.assign(params, filterParams(filter));
  }
  const [sort] = sorting;
  const ordering = sort && ORDERINGS[sort.id];
  if (ordering) {
    params.ordering = [sort.desc ? `-${ordering}` : ordering];
  }
  return params;
}
