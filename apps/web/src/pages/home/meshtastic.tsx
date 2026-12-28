import type { ReactElement, ReactNode } from "react";
import { defineMessages, FormattedMessage, useIntl } from "react-intl";
import { MESHTASTIC_URL } from "@/lib/site";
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
    defaultMessage: "One open source firmware runs on over 90 device models.",
  },
  firmwareLorawan: {
    id: "page.home.meshtastic.firmware.lorawan",
    defaultMessage: "Each maker usually writes its own firmware.",
  },
  sensors: { id: "page.home.meshtastic.sensors.name", defaultMessage: "Sensors" },
  sensorsMeshtastic: {
    id: "page.home.meshtastic.sensors.meshtastic",
    defaultMessage: "The firmware detects over 40 types of sensor.",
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

export function LandingMeshtastic(): ReactElement {
  const { formatMessage } = useIntl();
  return (
    <LandingSection
      band
      heading={
        <FormattedMessage
          id="page.home.meshtastic.heading"
          defaultMessage="LoRa mesh networks can do more than most people know."
        />
      }
      lead={
        <FormattedMessage
          id="page.home.meshtastic.lead"
          defaultMessage="We build on <meshtastic>Meshtastic</meshtastic> because we think its open source ecosystem makes better sensor networks than the usual Internet of Things tools."
          values={{
            meshtastic: (chunks: ReactNode) => (
              <a href={MESHTASTIC_URL} className="landing-inline-link">
                {chunks}
              </a>
            ),
          }}
        />
      }
    >
      <div className="landing-plate overflow-hidden">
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
              <th scope="col">{"Meshtastic"}</th>
              <th scope="col">{"LoRaWAN"}</th>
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
      </div>
    </LandingSection>
  );
}
