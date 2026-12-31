import { cx } from "@mtt/ui/utils";
import type { ReactElement } from "react";
import { defineMessages, FormattedMessage, useIntl } from "react-intl";
import { NewTabLink } from "@/components/new-tab-link";
import { LandingSection } from "./section";

const messages = defineMessages({
  range: { id: "page.home.meshtastic.range.name", defaultMessage: "Range" },
  rangeMeshtastic: {
    id: "page.home.meshtastic.range.meshtastic",
    defaultMessage: "Nodes relay each message from one to the next.",
  },
  rangeLorawan: {
    id: "page.home.meshtastic.range.lorawan",
    defaultMessage: "Devices usually send straight to a gateway.",
  },
  firmware: { id: "page.home.meshtastic.firmware.name", defaultMessage: "Firmware" },
  firmwareMeshtastic: {
    id: "page.home.meshtastic.firmware.meshtastic",
    defaultMessage: "One open source firmware compatible with more than 90 devices.",
  },
  firmwareLorawan: {
    id: "page.home.meshtastic.firmware.lorawan",
    defaultMessage: "Each maker usually writes its own firmware.",
  },
  sensors: { id: "page.home.meshtastic.sensors.name", defaultMessage: "Sensors" },
  sensorsMeshtastic: {
    id: "page.home.meshtastic.sensors.meshtastic",
    defaultMessage: "The firmware detects over 40 types of sensors.",
  },
  sensorsLorawan: {
    id: "page.home.meshtastic.sensors.lorawan",
    defaultMessage: "Most devices come with sensors the maker chose.",
  },
  format: { id: "page.home.meshtastic.format.name", defaultMessage: "Data format" },
  formatMeshtastic: {
    id: "page.home.meshtastic.format.meshtastic",
    defaultMessage: "Every node sends its readings in the same format.",
  },
  formatLorawan: {
    id: "page.home.meshtastic.format.lorawan",
    defaultMessage: "The format of the readings is left to each maker.",
  },
});

const rows = [
  { name: messages.range, meshtastic: messages.rangeMeshtastic, lorawan: messages.rangeLorawan },
  { name: messages.firmware, meshtastic: messages.firmwareMeshtastic, lorawan: messages.firmwareLorawan },
  { name: messages.sensors, meshtastic: messages.sensorsMeshtastic, lorawan: messages.sensorsLorawan },
  { name: messages.format, meshtastic: messages.formatMeshtastic, lorawan: messages.formatLorawan },
];

type LogoProps = { file: "meshtastic" | "lorawan"; alt: string; width: number; height: number; className: string };

/** Another project's logo, in its own version for each theme: their rules allow no other colours. */
function Logo({ file, alt, className, ...size }: LogoProps): ReactElement {
  return (
    <>
      <img {...size} alt={alt} src={`/brand/${file}-b.svg`} className={cx("w-auto dark:hidden", className)} />
      <img {...size} alt={alt} src={`/brand/${file}-w.svg`} className={cx("hidden w-auto dark:block", className)} />
    </>
  );
}

export function LandingMeshtastic(): ReactElement {
  const { formatMessage } = useIntl();
  return (
    <LandingSection
      split
      heading={
        <FormattedMessage
          id="page.home.meshtastic.heading"
          defaultMessage="LoRa mesh networks can do way more than most people think."
        />
      }
      lead={
        <FormattedMessage
          id="page.home.meshtastic.lead"
          defaultMessage="Meshtastic changes fast, and Mesh Things follows it for you."
        />
      }
    >
      <table
        aria-label={formatMessage({
          id: "page.home.meshtastic.tableLabel",
          defaultMessage: "Meshtastic compared with LoRaWAN",
        })}
        className="landing-compare w-full"
      >
        <thead>
          <tr>
            <td />
            <th scope="col">
              <NewTabLink href="https://meshtastic.org" className="inline-flex h-9 items-center gap-2.5">
                <Logo file="meshtastic" alt="" width={100} height={55} className="h-5" />
                {"Meshtastic®"}
              </NewTabLink>
            </th>
            <th scope="col">
              <NewTabLink href="https://lora-alliance.org" className="inline-flex h-9 items-center">
                <Logo file="lorawan" alt={"LoRaWAN"} width={514} height={166} className="h-9" />
              </NewTabLink>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ name, meshtastic, lorawan }) => (
            <tr key={name.id}>
              <th scope="row" className="text-text-secondary">
                {formatMessage(name)}
              </th>
              <td>{formatMessage(meshtastic)}</td>
              <td className="text-text-secondary">{formatMessage(lorawan)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </LandingSection>
  );
}
