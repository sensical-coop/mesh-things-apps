import type { ReactElement } from "react";
import { FormattedMessage, useIntl } from "react-intl";
import { LANDING_SECTIONS } from "@/lib/site";
import { LandingCard } from "./card";
import { LandingPacketFeed } from "./packet-feed";
import { richTextValues } from "./rich-text";
import { LandingSection } from "./section";

const gateways = [
  {
    id: "barcelona",
    nameId: "page.home.features.gateways.barcelona",
    nameDefault: "Barcelona gateway",
    stateId: "page.home.features.gateways.allowed",
    stateDefault: "Allowed",
  },
  {
    id: "madrid",
    nameId: "page.home.features.gateways.madrid",
    nameDefault: "Madrid gateway",
    stateId: "page.home.features.gateways.allowed",
    stateDefault: "Allowed",
  },
  {
    id: "valencia",
    nameId: "page.home.features.gateways.valencia",
    nameDefault: "Valencia node",
    stateId: "page.home.features.gateways.node",
    stateDefault: "Node",
  },
  {
    id: "fieldKit",
    nameId: "page.home.features.gateways.fieldKit",
    nameDefault: "Field kit",
    stateId: "page.home.features.gateways.blocked",
    stateDefault: "Blocked",
  },
] as const;

const bars = [40, 55, 48, 62, 70, 64, 80, 72, 68, 74, 90, 84] as const;

export function LandingFeatures(): ReactElement {
  const { formatMessage } = useIntl();
  return (
    <LandingSection
      id={LANDING_SECTIONS.features}
      heading={
        <FormattedMessage
          id="page.home.features.heading"
          defaultMessage="Control your mesh, your devices, and <secondary>the data they send.</secondary>"
          values={richTextValues}
        />
      }
    >
      <ul className="grid gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
        <LandingCard
          title={formatMessage({ id: "page.home.features.inventory.title", defaultMessage: "Real-time inventory" })}
          description={formatMessage({
            id: "page.home.features.inventory.description",
            defaultMessage: "Verify that your devices are working properly.",
          })}
          panelClass="h-44 overflow-hidden mask-b-from-72% p-0"
        >
          <LandingPacketFeed />
        </LandingCard>
        <LandingCard
          title={formatMessage({ id: "page.home.features.gateways.title", defaultMessage: "Control your data" })}
          description={formatMessage({
            id: "page.home.features.gateways.description",
            defaultMessage: "Add uplinks and control what gets stored.",
          })}
          panelClass="flex h-44 flex-col justify-center p-0"
        >
          <ul className="flex flex-col" aria-hidden>
            {gateways.map((row) => (
              <li key={row.id} className="flex h-8 items-center justify-between gap-3 px-3">
                <span className="min-w-0 truncate text-body-medium text-text-primary">
                  {formatMessage({ id: row.nameId, defaultMessage: row.nameDefault })}
                </span>
                <span className="shrink-0 text-body-regular text-text-secondary">
                  {formatMessage({ id: row.stateId, defaultMessage: row.stateDefault })}
                </span>
              </li>
            ))}
          </ul>
        </LandingCard>
        <LandingCard
          title={formatMessage({ id: "page.home.features.channels.title", defaultMessage: "Channels and charts" })}
          description={formatMessage({
            id: "page.home.features.channels.description",
            defaultMessage: "Charts per channel, at resolutions from 1 minute to 1 day.",
          })}
          panelClass="flex h-44 flex-col justify-end gap-3"
        >
          <p className="font-mono text-title-1-medium text-text-primary tabular-nums">22.4 °C</p>
          <p className="text-caption-1-regular text-text-tertiary">
            {formatMessage({
              id: "page.home.features.channels.sample",
              defaultMessage: "temperature · last 24 hours · avg",
            })}
          </p>
          <div className="flex h-16 items-end gap-1" aria-hidden>
            {bars.map((h, i) => (
              <span
                key={`${h}-${i}`}
                className="h-(--fill) min-w-0 flex-1 rounded-sm bg-accent-500/80"
                style={{ "--fill": `${h}%` }}
              />
            ))}
          </div>
        </LandingCard>
      </ul>
    </LandingSection>
  );
}
