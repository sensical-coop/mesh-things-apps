import { RiArrowLeftLine } from "@remixicon/react";
import { Link } from "@tanstack/react-router";
import { DocsPage } from "fumadocs-ui/layouts/spacious/page";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { usePageTitle } from "@/hooks/use-page-title";
import { LANDING_SLUG } from "@/lib/paths";

export function DocumentationNotFound(): ReactElement {
  const { formatMessage } = useIntl();
  const title = formatMessage({ id: "notFound.docsPage.title", defaultMessage: "Page not found" });
  usePageTitle(title);

  return (
    <DocsPage toc={[]}>
      <section className="oa-squircle oa-arrive flex flex-col items-start gap-3 bg-background-secondary-default p-6 shadow-card sm:p-10">
        <p className="font-mono text-caption-1-regular text-text-tertiary">404</p>
        <h1 className="text-title-2-medium text-text-primary">{title}</h1>
        <p className="max-w-prose text-body-regular text-text-secondary">
          {formatMessage({
            id: "notFound.docsPage.description",
            defaultMessage: "The documentation has no page at this address.",
          })}
        </p>
        <Link
          to="/$"
          params={{ _splat: LANDING_SLUG }}
          className="mt-2 inline-flex items-center gap-2 rounded-full bg-background-primary-default px-3 py-2 text-body-medium text-text-primary"
        >
          <RiArrowLeftLine aria-hidden className="size-4" />
          {formatMessage({ id: "notFound.docsPage.back", defaultMessage: "Back to the documentation" })}
        </Link>
      </section>
    </DocsPage>
  );
}
