import type { ReactElement } from "react";
import { FormattedMessage, useIntl } from "react-intl";
import { LANDING_SECTIONS } from "@/lib/site";
import { LandingCard } from "./card";
import { LandingGlobe } from "./globe";
import { LandingPacketFeed } from "./packet-feed";
import { richTextValues } from "./rich-text";
import { LandingSection } from "./section";

const privacy = [
  {
    id: "page",
    labelId: "page.home.proof.privacy.page.label",
    labelDefault: "Raspberry Pi",
    valueId: "page.home.proof.privacy.page.value",
    valueDefault: "Lite version",
  },
  {
    id: "console",
    labelId: "page.home.proof.privacy.console.label",
    labelDefault: "Cloud solutions",
    valueId: "page.home.proof.privacy.console.value",
    valueDefault: "All features enabled",
  },
  {
    id: "radio",
    labelId: "page.home.proof.privacy.radio.label",
    labelDefault: "Radio",
    valueId: "page.home.proof.privacy.radio.value",
    valueDefault: "Meshtastic compatible",
  },
  {
    id: "packets",
    labelId: "page.home.proof.privacy.packets.label",
    labelDefault: "Packets",
    valueId: "page.home.proof.privacy.packets.value",
    valueDefault: "Telemetry packets of all types",
  },
] as const;

export function LandingProof(): ReactElement {
  const { formatMessage } = useIntl();
  return (
    <LandingSection
      id={LANDING_SECTIONS.proof}
      heading={
        <FormattedMessage
          id="page.home.proof.heading"
          defaultMessage="Live data in two clicks, <secondary>deploy as you need.</secondary>"
          values={richTextValues}
        />
      }
    >
      <ul className="grid gap-4 sm:gap-6 lg:grid-cols-3">
        <LandingCard
          title={formatMessage({ id: "page.home.proof.packets.title", defaultMessage: "Data packets" })}
          description={formatMessage({
            id: "page.home.proof.packets.description",
            defaultMessage: "Get data from your nodes in real time.",
          })}
          panelClass="h-52 overflow-hidden mask-b-from-72% p-0"
        >
          <LandingPacketFeed />
        </LandingCard>
        <LandingCard
          title={formatMessage({ id: "page.home.proof.globe.title", defaultMessage: "Visualize your mesh" })}
          description={formatMessage({
            id: "page.home.proof.globe.description",
            defaultMessage: "Map your nodes automatically.",
          })}
          panelClass="h-52 overflow-hidden p-0"
        >
          <LandingGlobe />
        </LandingCard>
        <LandingCard
          title={formatMessage({ id: "page.home.proof.lora.title", defaultMessage: "Deploy locally or on the cloud" })}
          description={formatMessage({
            id: "page.home.proof.lora.description",
            defaultMessage: "Deploy on a Raspberry Pi, with forwarding options.",
          })}
          panelClass="flex h-52 flex-col justify-center p-0"
        >
          <ul className="flex flex-col" aria-hidden>
            {privacy.map((row) => (
              <li key={row.id} className="flex h-8 items-center justify-between gap-3 px-3">
                <span className="text-body-medium text-text-primary">
                  {formatMessage({ id: row.labelId, defaultMessage: row.labelDefault })}
                </span>
                <span className="shrink-0 text-body-regular text-text-secondary">
                  {formatMessage({ id: row.valueId, defaultMessage: row.valueDefault })}
                </span>
              </li>
            ))}
          </ul>
        </LandingCard>
      </ul>
    </LandingSection>
  );
}
