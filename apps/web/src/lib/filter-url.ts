import { formatListFilterValue, setOperators, valuelessOperators } from "@mtt/contracts/list-filter";
import {
  createFilterQuery,
  createFilterRule,
  flattenFilterConditions,
} from "@mtt/ui/vendor/reui/filters/filters-query";
import type { FilterQuery } from "@mtt/ui/vendor/reui/filters/filters-types";
import { createParser } from "nuqs";

/** A condition counts when it takes no value or has one. */
export function hasFilterValue(operator: string, values: ReadonlyArray<unknown>): boolean {
  return valuelessOperators.has(operator) || values.length > 0;
}

export type ParsedFilterValue = {
  operator: string;
  values: Array<string>;
};

export function toWireOperator(operator: string): string {
  switch (operator) {
    case "is_none_of":
      return "is_not_any_of";
    case "eq":
      return "equals";
    case "gt":
      return "greater_than";
    case "lt":
      return "less_than";
    // Multiselect fields (a device's telemetry variants) keep their set operators:
    // the API and the web's row filter both read has_any_of / has_all_of / has_none_of.
    default:
      return operator;
  }
}

export const parseAsFilterValue = createParser({
  parse(query) {
    if (!query) {
      return null;
    }
    const idx = query.indexOf(":");
    if (idx === -1) {
      return null;
    }
    const operator = query.slice(0, idx);
    const valuesPart = query.slice(idx + 1);
    const values = valuesPart ? valuesPart.split("|").filter((v) => v.length > 0) : [];
    if (!hasFilterValue(operator, values)) {
      return null;
    }
    return { operator, values };
  },
  serialize(value) {
    if (!value) {
      return "";
    }
    if (!hasFilterValue(value.operator, value.values)) {
      return "";
    }
    return formatListFilterValue(value);
  },
});

export function filterUrlPatchEquals(
  a: Record<string, ParsedFilterValue | null>,
  b: Record<string, ParsedFilterValue | null>,
): boolean {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const key of keys) {
    if (JSON.stringify(a[key] ?? null) !== JSON.stringify(b[key] ?? null)) {
      return false;
    }
  }
  return true;
}

export function queryToUrlPatch(query: FilterQuery, urlKeys: Record<string, string>) {
  const patch: Record<string, ParsedFilterValue | null> = {};
  for (const urlKey of Object.values(urlKeys)) {
    patch[urlKey] = null;
  }
  for (const condition of flattenFilterConditions(query)) {
    const urlKey = urlKeys[condition.field];
    if (!urlKey) {
      continue;
    }
    const values = condition.values.map(String).filter((v) => v.length > 0);
    if (!hasFilterValue(condition.operator, values)) {
      continue;
    }
    patch[urlKey] = { operator: condition.operator, values };
  }
  return patch;
}

export function urlStateToQuery(
  urlState: Record<string, ParsedFilterValue | null>,
  urlKeys: Record<string, string>,
): FilterQuery {
  const byUrl = new Map(Object.entries(urlKeys).map(([field, urlKey]) => [urlKey, field]));
  const rules = [];
  for (const [urlKey, parsed] of Object.entries(urlState)) {
    if (!parsed) {
      continue;
    }
    const field = byUrl.get(urlKey);
    if (!field) {
      continue;
    }
    const value = valuelessOperators.has(parsed.operator)
      ? undefined
      : setOperators.has(toWireOperator(parsed.operator)) || parsed.values.length > 1
        ? parsed.values
        : parsed.values[0];
    rules.push(
      createFilterRule({
        id: `url-${field}`,
        path: [field],
        operator: parsed.operator,
        value,
      }),
    );
  }
  return createFilterQuery(rules);
}
