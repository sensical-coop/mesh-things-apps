import type { Locale } from "@mtt/features/locale/locale";
import { useLocale } from "@mtt/features/locale/use-locale";
import { createFileRoute, notFound, useParams } from "@tanstack/react-router";
import { DocsBody, DocsDescription, DocsPage, DocsTitle } from "fumadocs-ui/layouts/spacious/page";
import defaultMdxComponents from "fumadocs-ui/mdx";
import { DocsDiagram } from "@/components/diagram";
import { DocumentationNotFound } from "@/components/not-found";
import { docsSource } from "@/lib/source";

function docsPage(splat: string | undefined, locale?: Locale) {
  const slugs = splat?.split("/").filter(Boolean) ?? [];
  return docsSource.getPage(slugs, locale) ?? docsSource.getPage(slugs);
}

export const Route = createFileRoute("/_docs/$")({
  ssr: false,
  component: DocumentationPage,
  notFoundComponent: DocumentationNotFound,
  loader: async ({ params }) => {
    if (!docsPage(params._splat)) {
      throw notFound();
    }
  },
});

function DocumentationPage() {
  const { _splat } = useParams({ strict: false });
  const [locale] = useLocale();
  const page = docsPage(_splat, locale);
  if (!page) {
    throw notFound();
  }
  const Content = page.data.body;

  return (
    <DocsPage toc={page.data.toc}>
      <DocsTitle>{page.data.title}</DocsTitle>
      <DocsDescription>{page.data.description}</DocsDescription>
      <DocsBody>
        <Content components={{ ...defaultMdxComponents, Diagram: DocsDiagram }} />
      </DocsBody>
    </DocsPage>
  );
}
