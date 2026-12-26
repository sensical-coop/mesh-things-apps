import type { DevicesListParams } from "@mtt/contracts";
import { listQueryBoolean, parseListQuery } from "@mtt/contracts/list-filter";
import type { ListFilter } from "@mtt/contracts/list-filter";
import { PAGE_SIZE } from "@mtt/ui/hooks/use-table-view";
import type { TableView } from "@mtt/ui/hooks/use-table-view";

/** The API's name for each sortable column of the devices table. */
const ORDERINGS: Partial<Record<string, "name" | "last_seen">> = { device: "name", last_seen: "last_seen" };

function filterParams({ field, operator, values }: ListFilter, queryString: string): DevicesListParams {
  switch (field) {
    case "label":
      return { search: values.join("|") };
    case "mesh_id":
      return operator === "is_not" || operator === "is_not_any_of"
        ? { mesh_id__not_in: values }
        : { mesh_id__in: values };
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
      return { [field]: listQueryBoolean(queryString, field) };
    default:
      return {};
  }
}

/** The request for one page of the devices table, from its filters' query string, sort and page. */
export function deviceListParams(
  queryString: string,
  { sorting, pageIndex }: Pick<TableView, "sorting" | "pageIndex">,
): DevicesListParams & { limit: number } {
  const params: DevicesListParams & { limit: number } = { limit: PAGE_SIZE, offset: pageIndex * PAGE_SIZE };
  for (const filter of parseListQuery(queryString)) {
    Object.assign(params, filterParams(filter, queryString));
  }
  const [sort] = sorting;
  const ordering = sort && ORDERINGS[sort.id];
  if (ordering) {
    params.ordering = [sort.desc ? `-${ordering}` : ordering];
  }
  return params;
}
