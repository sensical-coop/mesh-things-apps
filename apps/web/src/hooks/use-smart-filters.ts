import { formatListFilterValue } from "@mtt/contracts/list-filter";
import { createFilterQuery, flattenFilterConditions } from "@mtt/ui/vendor/reui/filters/filters-query";
import type { FilterField, FilterQuery } from "@mtt/ui/vendor/reui/filters/filters-types";
import { useQueryStates } from "nuqs";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  filterUrlPatchEquals,
  parseAsFilterValue,
  queryToUrlPatch,
  toWireOperator,
  urlStateToQuery,
} from "@/lib/filter-url";

const NONE_ARITY = new Set(["empty", "not_empty"]);

function isActiveCondition(operator: string, values: Array<unknown>): boolean {
  if (NONE_ARITY.has(operator)) {
    return true;
  }
  return values.some((v) => v !== "" && v != null && String(v).trim() !== "");
}

function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(t);
  }, [value, delayMs]);
  return debounced;
}

export type FilterSpec = Omit<FilterField, "id"> & {
  key: string;
  urlKey: string;
};

export type SmartFilters = {
  fields: Array<FilterField>;
  query: FilterQuery;
  active: boolean;
  onChange: (next: FilterQuery) => void;
  clear: () => void;
  queryString: string;
};

export function useSmartFilters({ specs }: { specs: Array<FilterSpec> }): SmartFilters {
  const fields = useMemo<Array<FilterField>>(
    () =>
      specs.map(({ urlKey: _urlKey, key, ...field }) => ({
        ...field,
        id: key,
        defaultOperator: field.type === "text" && !field.defaultOperator ? "contains" : field.defaultOperator,
      })),
    [specs],
  );
  const urlKeys = useMemo(() => Object.fromEntries(specs.map((s) => [s.key, s.urlKey])), [specs]);

  const parsers = useMemo(() => {
    const p: Record<string, typeof parseAsFilterValue> = {};
    for (const urlKey of new Set(Object.values(urlKeys))) {
      p[urlKey] = parseAsFilterValue;
    }
    return p;
  }, [urlKeys]);

  const [urlState, setUrlState] = useQueryStates(parsers, {
    history: "replace",
    shallow: true,
  });

  // An old link can carry an operator its field no longer offers: its chip would filter nothing.
  const urlQuery = useMemo(() => {
    const offered = Object.entries(urlState).filter(([urlKey, value]) => {
      const operators = specs.find((spec) => spec.urlKey === urlKey)?.operators;
      return (
        !value ||
        !Array.isArray(operators) ||
        operators.some((operator) => toWireOperator(operator.value) === toWireOperator(value.operator))
      );
    });
    return urlStateToQuery(Object.fromEntries(offered), urlKeys);
  }, [urlState, urlKeys, specs]);
  const [draft, setDraft] = useState<FilterQuery | null>(null);
  const query = draft ?? urlQuery;

  const onChange = useCallback(
    (changed: FilterQuery) => {
      // "Negate" on an operator without an opposite sets a flag no list can filter by.
      const next = {
        ...changed,
        rules: changed.rules.map((rule) => (rule.type === "rule" && rule.negated ? { ...rule, negated: false } : rule)),
      };
      setDraft(next);
      const patch = queryToUrlPatch(next, urlKeys);
      if (!filterUrlPatchEquals(patch, urlState)) {
        void setUrlState(patch);
      }
    },
    [setUrlState, urlKeys, urlState],
  );

  const clear = useCallback(() => {
    const empty = createFilterQuery([]);
    setDraft(empty);
    void setUrlState(queryToUrlPatch(empty, urlKeys));
  }, [setUrlState, urlKeys]);

  const active = flattenFilterConditions(query).filter((c) => isActiveCondition(c.operator, c.values));
  const queryString = useMemo(
    () =>
      active
        .map((c) => {
          const wire = { operator: toWireOperator(c.operator), values: c.values.map(String) };
          return `${encodeURIComponent(c.field)}=${encodeURIComponent(formatListFilterValue(wire))}`;
        })
        .join("&"),
    [active],
  );
  // ponytail: fixed 400ms — text filters refire per keystroke
  const debouncedQueryString = useDebouncedValue(queryString, 400);

  return {
    fields,
    query,
    active: active.length > 0,
    onChange,
    clear,
    queryString: debouncedQueryString,
  };
}
