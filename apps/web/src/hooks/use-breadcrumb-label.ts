import { createContext, useContext, useEffect } from "react";

export type Crumb = { to: string; label: string };
/** What a detail page tells the breadcrumb: its record, and the crumbs above it when they are not just the section. */
export type BreadcrumbRecord = { label?: string; trail?: Crumb[] };

/** Set by the console shell; a detail page names its record through `useBreadcrumbLabel`. */
export const BreadcrumbLabelContext = createContext<(record: BreadcrumbRecord | undefined) => void>(() => {});

/**
 * Names the current record in the console breadcrumb (a mesh's title, a device's name).
 * `trail` replaces the section crumb, for a record that lives under another (a device under its mesh).
 */
export function useBreadcrumbLabel(label: string | undefined, trail?: Crumb[]): void {
  const setRecord = useContext(BreadcrumbLabelContext);
  // Callers build `trail` inline; keyed by value so a new array each render does not loop.
  const trailKey = JSON.stringify(trail ?? null);
  useEffect(() => {
    setRecord({ label, trail: (JSON.parse(trailKey) as Crumb[] | null) ?? undefined });
    return () => setRecord(undefined);
  }, [label, trailKey, setRecord]);
}
