import { useEffect } from "react";
import { APP_URL } from "@/lib/site";

/** The title, description and canonical address of a public page, over index.html's own until it closes. */
export function usePageMeta({ title, description, path }: { title: string; description: string; path: string }): void {
  useEffect(() => {
    const meta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    const before = { title: document.title, description: meta?.content ?? "" };
    const canonical = document.createElement("link");
    canonical.rel = "canonical";
    canonical.href = `${APP_URL}${path}`;
    document.head.append(canonical);
    document.title = title;
    if (meta) {
      meta.content = description;
    }
    return () => {
      canonical.remove();
      document.title = before.title;
      if (meta) {
        meta.content = before.description;
      }
    };
  }, [title, description, path]);
}
