import { RiArrowLeftLine } from "@remixicon/react";
import type { ReactElement } from "react";
import { defineMessage, useIntl } from "react-intl";
import { RouterButtonLink } from "@/components/router-button-link";
import { routes } from "@/router";

type NotFoundKind = "site" | "page" | "mesh" | "device" | "blueprint" | "operatorRequest";

export type NotFoundProps = {
  /** What was missing: picks the copy and where the way back leads. */
  kind?: NotFoundKind;
};

const pageTitle = defineMessage({ id: "notFound.page.title", defaultMessage: "Page not found" });

const COPY = {
  site: {
    title: pageTitle,
    description: defineMessage({
      id: "notFound.site.description",
      defaultMessage: "Check the link, or start from the home page.",
    }),
    back: defineMessage({ id: "notFound.site.back", defaultMessage: "Back to the home page" }),
    to: routes.home,
  },
  page: {
    title: pageTitle,
    description: defineMessage({
      id: "notFound.page.description",
      defaultMessage: "Check the link, or go back to your meshes.",
    }),
    back: defineMessage({ id: "notFound.page.back", defaultMessage: "Back to meshes" }),
    to: routes.meshes,
  },
  mesh: {
    title: defineMessage({ id: "notFound.mesh.title", defaultMessage: "Mesh not found" }),
    description: defineMessage({
      id: "notFound.mesh.description",
      defaultMessage: "This mesh doesn't exist, or you don't have access to it.",
    }),
    back: defineMessage({ id: "notFound.mesh.back", defaultMessage: "Back to meshes" }),
    to: routes.meshes,
  },
  device: {
    title: defineMessage({ id: "notFound.device.title", defaultMessage: "Device not found" }),
    description: defineMessage({
      id: "notFound.device.description",
      defaultMessage: "This device doesn't exist, or you don't have access to it.",
    }),
    back: defineMessage({ id: "notFound.device.back", defaultMessage: "Back to devices" }),
    to: routes.devices,
  },
  blueprint: {
    title: defineMessage({ id: "notFound.blueprint.title", defaultMessage: "Blueprint not found" }),
    description: defineMessage({
      id: "notFound.blueprint.description",
      defaultMessage: "This blueprint doesn't exist, or you don't have access to it.",
    }),
    back: defineMessage({ id: "notFound.blueprint.back", defaultMessage: "Back to blueprints" }),
    to: routes.blueprints,
  },
  operatorRequest: {
    title: defineMessage({ id: "notFound.operatorRequest.title", defaultMessage: "Request not found" }),
    description: defineMessage({
      id: "notFound.operatorRequest.description",
      defaultMessage: "This operator request doesn't exist.",
    }),
    back: defineMessage({ id: "notFound.operatorRequest.back", defaultMessage: "Back to operator requests" }),
    to: routes.operatorRequests,
  },
};

/** The 404: an unknown path, a malformed id, or an id the API doesn't know. */
export function NotFound({ kind = "page" }: NotFoundProps): ReactElement {
  const { formatMessage } = useIntl();
  const copy = COPY[kind];

  return (
    <section className="oa-squircle oa-arrive flex flex-col items-start gap-3 bg-background-secondary-default p-6 shadow-card sm:p-10">
      <p className="font-mono text-caption-1-regular text-text-tertiary">404</p>
      <h1 className="text-title-2-medium text-text-primary">{formatMessage(copy.title)}</h1>
      <p className="max-w-prose text-body-regular text-text-secondary">{formatMessage(copy.description)}</p>
      <RouterButtonLink to={copy.to} size="xs" variant="secondary" leadingIcon={RiArrowLeftLine} className="mt-2">
        {formatMessage(copy.back)}
      </RouterButtonLink>
    </section>
  );
}
