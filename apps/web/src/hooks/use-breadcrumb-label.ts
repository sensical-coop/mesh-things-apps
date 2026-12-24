import { useMatch } from "@tanstack/react-router";
import { createContext, useContext, useEffect } from "react";

/** `label` is undefined while the record's name loads. */
export type Crumb = { to: string; label?: string };
/** What a detail page tells the breadcrumb: its record, and the crumbs above it when they are not just the section. */
export type BreadcrumbRecord = { path: string; label?: string; trail?: Array<Crumb> };

/** Set by the console shell; a detail page names its record through `useBreadcrumbLabel`. */
export const BreadcrumbLabelContext = createContext<(record: BreadcrumbRecord | undefined) => void>(() => {});

/**
 * Names the current record in the console breadcrumb (a mesh's title, a device's name).
 * `trail` replaces the section crumb, for a record that lives under another (a device under its mesh).
 */
export function useBreadcrumbLabel(label: string | undefined, trail?: Array<Crumb>): void {
  const setRecord = useContext(BreadcrumbLabelContext);
  // Tagged with the page's own match: while navigating away it still renders, under the shell's new location.
  const path = useMatch({ strict: false, select: (match) => match.pathname });
  // Callers build `trail` inline; keyed by value so a new array each render does not loop.
  const trailKey = JSON.stringify(trail ?? null);
  useEffect(() => {
    setRecord({ path, label, trail: (JSON.parse(trailKey) as Array<Crumb> | null) ?? undefined });
    return () => setRecord(undefined);
  }, [path, label, trailKey, setRecord]);
}
