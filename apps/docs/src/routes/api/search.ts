import { createFileRoute } from "@tanstack/react-router";
import { createFromSource } from "fumadocs-core/search/server";
import { docsPath } from "@/lib/paths";
import { docsSource } from "@/lib/source";

const search = createFromSource(docsSource, {
  buildIndex(page) {
    // Search navigates by public href, which carries the `/docs` base.
    const url = docsPath(page.url);
    return {
      title: page.data.title,
      description: page.data.description,
      url,
      id: `${page.locale ?? "en"}:${url}`,
      structuredData: page.data.structuredData,
    };
  },
});

export const Route = createFileRoute("/api/search")({
  server: {
    handlers: {
      GET: async ({ request }) => search.GET(request),
    },
  },
});
