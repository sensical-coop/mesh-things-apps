import { createContext, useContext, useEffect } from "react";

/** Set by the console shell; a detail page names its record through `useBreadcrumbLabel`. */
export const BreadcrumbLabelContext = createContext<(label: string | undefined) => void>(() => {});

/** Names the current record in the console breadcrumb (a mesh's title, a device's name). */
export function useBreadcrumbLabel(label: string | undefined): void {
  const setLabel = useContext(BreadcrumbLabelContext);
  useEffect(() => {
    setLabel(label);
    return () => setLabel(undefined);
  }, [label, setLabel]);
}
