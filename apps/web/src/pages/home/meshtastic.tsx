import type { ReactElement } from "react";
import { defineMessages, FormattedMessage, useIntl } from "react-intl";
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

export function LandingMeshtastic(): ReactElement {
  const { formatMessage } = useIntl();
  return (
    <LandingSection
      split
      band="inverse"
      heading={
        <FormattedMessage
          id="page.home.meshtastic.heading"
          defaultMessage="LoRa mesh networks can do way more than most people think."
        />
      }
      lead={
        <FormattedMessage
          id="page.home.readings.keepUp.text"
          defaultMessage="Mesh networks offer incredible features and their popularity is on the rise. Meshtastic firmware is powerful, but it changes fast. Mesh Things follows the firmware development so that you don't have to worry about it. Let us take care of it."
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
    </LandingSection>
  );
}
