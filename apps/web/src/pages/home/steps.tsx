import type { ReactElement } from "react";
import { FormattedMessage, useIntl } from "react-intl";
import { LANDING_SECTIONS } from "@/lib/site";
import { LandingCard } from "./card";
import { LandingPacketFeed } from "./packet-feed";
import { richTextValues } from "./rich-text";
import { LandingSection } from "./section";

const channels = [
  {
    id: "temperature",
    nameId: "page.home.steps.channels.temperature",
    nameDefault: "temperature",
    value: "30",
    fill: "40%",
  },
  { id: "humidity", nameId: "page.home.steps.channels.humidity", nameDefault: "humidity", value: "65", fill: "65%" },
  { id: "co2", nameId: "page.home.steps.channels.co2", nameDefault: "CO2", value: "450", fill: "10%" },
  { id: "battery", nameId: "page.home.steps.channels.battery", nameDefault: "battery", value: "30", fill: "30%" },
] as const;

export function LandingSteps(): ReactElement {
  const { formatMessage } = useIntl();
  return (
    <LandingSection
      id={LANDING_SECTIONS.why}
      heading={
        <FormattedMessage
          id="page.home.steps.heading"
          defaultMessage="Get started in three steps. <secondary>Name your network, add your devices and visualize your data.</secondary>"
          values={richTextValues}
        />
      }
    >
      <ul className="grid gap-4 sm:gap-6 lg:grid-cols-3">
        <LandingCard
          title={
            <>
              <span className="font-mono text-caption-1-medium text-text-tertiary">01</span>
              {formatMessage({ id: "page.home.steps.registerMesh.title", defaultMessage: "Register a mesh" })}
            </>
          }
          description={formatMessage({
            id: "page.home.steps.registerMesh.description",
            defaultMessage:
              "Create a mesh, add the PSKs and your gateways, and the rest of the nodes are auto-discovered.",
          })}
          panelClass="flex h-44 flex-col justify-center font-mono text-caption-1-regular text-text-secondary"
        >
          <p className="mt-2">
            {formatMessage({ id: "page.home.steps.registerMesh.create", defaultMessage: "$ create mesh west-med" })}
          </p>
          <p className="mt-2 text-text-primary">
            {formatMessage({ id: "page.home.steps.registerMesh.created", defaultMessage: "created west-med" })}
          </p>
          <p className="mt-2">
            {formatMessage({
              id: "page.home.steps.registerMesh.pskHint",
              defaultMessage: "$ create psk and gateway",
            })}
          </p>
          <p className="mt-2 text-text-primary">
            {formatMessage({
              id: "page.home.steps.registerMesh.pskCreated",
              defaultMessage: "created psk and gateway",
            })}
          </p>
        </LandingCard>
        <LandingCard
          title={
            <>
              <span className="font-mono text-caption-1-medium text-text-tertiary">02</span>
              {formatMessage({ id: "page.home.steps.packetsLand.title", defaultMessage: "Start receiving data" })}
            </>
          }
          description={formatMessage({
            id: "page.home.steps.packetsLand.description",
            defaultMessage:
              "Your gateways decode the traffic. Telemetry, position and nodeinfo packets are stored as they arrive.",
          })}
          panelClass="h-44 overflow-hidden mask-b-from-72% p-0"
        >
          <LandingPacketFeed />
        </LandingCard>
        <LandingCard
          title={
            <>
              <span className="font-mono text-caption-1-medium text-text-tertiary">03</span>
              {formatMessage({
                id: "page.home.steps.readBack.title",
                defaultMessage: "Access your data and act on it",
              })}
            </>
          }
          description={formatMessage({
            id: "page.home.steps.readBack.description",
            defaultMessage: "Access your data in real time, process it, and enable alarms if needed.",
          })}
          panelClass="flex h-44 flex-col justify-center gap-3"
          aria-hidden
        >
          {channels.map((channel) => (
            <div key={channel.id} className="flex items-center gap-3">
              <p className="w-24 shrink-0 truncate text-caption-1-medium text-text-primary">
                {formatMessage({ id: channel.nameId, defaultMessage: channel.nameDefault })}
              </p>
              <div className="h-1.5 min-w-0 flex-1 rounded-full bg-background-tertiary-default">
                <div className="h-full w-(--fill) rounded-full bg-accent-500" style={{ "--fill": channel.fill }} />
              </div>
              <p className="w-8 shrink-0 text-right font-mono text-caption-1-regular text-text-tertiary tabular-nums">
                {channel.value}
              </p>
            </div>
          ))}
        </LandingCard>
      </ul>
    </LandingSection>
  );
}
