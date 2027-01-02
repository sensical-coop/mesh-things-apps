import { useEffect } from "react";

/** The name of a page in the browser tab, over the root's own until it closes. */
export function usePageTitle(title: string): void {
  useEffect(() => {
    const before = document.title;
    document.title = `${title} · Mesh Things Docs`;
    return () => {
      document.title = before;
    };
  }, [title]);
}
