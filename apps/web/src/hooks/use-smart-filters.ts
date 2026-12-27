import { createFilterOperators } from "@mtt/ui/vendor/reui/filters/filters-operators";
import type { FilterField, FilterQuery, FilterValueType } from "@mtt/ui/vendor/reui/filters/filters-types";
import { useQueryStates } from "nuqs";
import { useEffect, useMemo, useState } from "react";
import { useTranslatedFilterOperatorLabels } from "@/hooks/use-translated-filter-operator-labels";
import { activeFilters, filterQuery, formatUrlFilter, parseAsUrlFilter } from "@/lib/filter-url";
import type { UrlFilter } from "@/lib/filter-url";
import { matchesFilter } from "@/lib/list-filter";
import type { ListFilter } from "@/lib/list-filter";

function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(t);
  }, [value, delayMs]);
  return debounced;
}

/** A filter of a list: its bar field, and for a list filtered here, what it reads off a row (many values for a multi-valued field). */
export type FilterSpec<Row = never> = Omit<FilterField, "id" | "type" | "operators"> & {
  key: string;
  read?: (row: Row) => string | ReadonlyArray<string>;
  /** Where the URL keeps it, when not under its `key`. */
  urlKey?: string;
  type: FilterValueType;
};

export type SmartFilters<Row = never> = {
  fields: Array<FilterField>;
  query: FilterQuery;
  /** Whether what the bar shows narrows the list. */
  active: boolean;
  onChange: (next: FilterQuery) => void;
  show: (filters: ReadonlyArray<ListFilter>) => void;
  /** Whether a row passes the filters applied; for a list whose specs have `read`. */
  matches: (row: Row) => boolean;
  /** The filters to apply, once typing pauses. */
  applied: Array<ListFilter>;
  /** Changes with `applied`: what a table goes back to its first page on. */
  appliedKey: string;
};

export function useSmartFilters<Row = never>({
  specs,
  operators: supported,
}: {
  specs: Array<FilterSpec<Row>>;
  /** The operators the list understands for a field, by its key, when not all of its type's. */
  operators?: Partial<Record<string, ReadonlyArray<string>>>;
}): SmartFilters<Row> {
  const operatorLabels = useTranslatedFilterOperatorLabels();
  const fields = useMemo(() => {
    const byType = createFilterOperators(operatorLabels);
    return specs.map(({ urlKey: _urlKey, read: _read, key, ...field }) => ({
      ...field,
      id: key,
      operators: byType[field.type].filter(({ value }) => supported?.[key]?.includes(value) ?? true),
    }));
  }, [specs, supported, operatorLabels]);

  const parsers = useMemo(
    () => Object.fromEntries(specs.map(({ key, urlKey = key }) => [urlKey, parseAsUrlFilter])),
    [specs],
  );
  const [urlState, setUrlState] = useQueryStates(parsers, { history: "replace", shallow: true });

  // An old link can carry an operator its field no longer offers: its chip would filter nothing.
  const urlQuery = useMemo(
    () =>
      filterQuery(
        specs.flatMap(({ key, urlKey = key }) => {
          const filter = urlState[urlKey];
          const offered = fields.find((field) => field.id === key)?.operators;
          return filter && offered?.some(({ value }) => value === filter.operator) ? [{ field: key, ...filter }] : [];
        }),
      ),
    [urlState, specs, fields],
  );

  const urlOf = (query: FilterQuery) => {
    const byField = new Map(activeFilters(query).map((filter) => [filter.field, filter]));
    return Object.fromEntries(
      specs.map(({ key, urlKey = key }): [string, UrlFilter | null] => {
        const filter = byField.get(key);
        return [urlKey, filter ? { operator: filter.operator, values: filter.values } : null];
      }),
    );
  };
  const isInUrl = (query: FilterQuery) =>
    Object.entries(urlOf(query)).every(([urlKey, filter]) => {
      const current = urlState[urlKey];
      return (filter && formatUrlFilter(filter)) === (current ? formatUrlFilter(current) : null);
    });

  // The bar keeps what the URL can't hold, a filter without a value yet, until a link changes the URL under it.
  const [draft, setDraft] = useState<FilterQuery | null>(null);
  const query = draft && isInUrl(draft) ? draft : urlQuery;

  const onChange = (changed: FilterQuery) => {
    // "Negate" on an operator without an opposite sets a flag no list can filter by.
    const next = {
      ...changed,
      rules: changed.rules.map((rule) => (rule.type === "rule" && rule.negated ? { ...rule, negated: false } : rule)),
    };
    setDraft(next);
    if (!isInUrl(next)) {
      void setUrlState(urlOf(next));
    }
  };

  const active = activeFilters(query);
  // shortcut: a fixed 400 ms for every filter, because a text one changes with each key; make it per type if picks feel slow.
  const appliedKey = useDebouncedValue(JSON.stringify(active), 400);
  const applied = useMemo(() => JSON.parse(appliedKey) as Array<ListFilter>, [appliedKey]);

  const matches = (row: Row) =>
    applied.every((filter) => {
      // The filters lag the specs by the typing pause, so one can outlive its spec: it narrows nothing.
      const read = specs.find(({ key }) => key === filter.field)?.read;
      return !read || matchesFilter(read(row), filter);
    });

  return {
    fields,
    query,
    active: active.length > 0,
    onChange,
    show: (filters) => onChange(filterQuery(filters)),
    matches,
    applied,
    appliedKey,
  };
}
