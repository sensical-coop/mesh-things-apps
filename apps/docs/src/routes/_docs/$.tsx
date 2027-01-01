import type { Locale } from "@mtt/features/locale/locale";
import { useLocale } from "@mtt/features/locale/use-locale";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { DocsBody, DocsDescription, DocsPage, DocsTitle } from "fumadocs-ui/layouts/spacious/page";
import defaultMdxComponents from "fumadocs-ui/mdx";
import { use } from "react";
import { DocsDiagram } from "@/components/diagram";
import { DocumentationNotFound } from "@/components/not-found";
import { usePageTitle } from "@/hooks/use-page-title";
import { docsClient, docsSource } from "@/lib/source";

function docsPage(splat: string, locale: Locale) {
  const page = docsSource.getPage(splat.split("/").filter(Boolean), locale);
  if (!page) {
    throw notFound();
  }
  return { path: page.path, title: page.data.title, description: page.data.description };
}

const loadPage = createServerFn({ method: "GET" })
  .validator(String)
  .handler(async ({ data }) => ({ en: docsPage(data, "en"), es: docsPage(data, "es") }));

export const Route = createFileRoute("/_docs/$")({
  ssr: false,
  component: DocumentationPage,
  notFoundComponent: DocumentationNotFound,
  loader: ({ params }) => loadPage({ data: params._splat ?? "" }),
  staleTime: Infinity,
});

function DocumentationPage() {
  const [locale] = useLocale();
  const { path, title, description } = Route.useLoaderData()[locale];
  usePageTitle(title);
  const page = docsClient.getPage(path);
  if (!page) {
    throw notFound();
  }
  const { toc } = use(page.load());
  const Content = page.body;

  return (
    <DocsPage toc={toc}>
      <DocsTitle>{title}</DocsTitle>
      <DocsDescription>{description}</DocsDescription>
      <DocsBody>
        <Content components={{ ...defaultMdxComponents, Diagram: DocsDiagram }} />
      </DocsBody>
    </DocsPage>
  );
}
