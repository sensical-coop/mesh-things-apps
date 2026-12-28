import type { ReactElement } from "react";
import { defineMessages, FormattedMessage, useIntl } from "react-intl";
import type { MessageDescriptor } from "react-intl";
import { LandingSection } from "./section";

const messages = defineMessages({
  temperature: { id: "page.home.live.temperature", defaultMessage: "{node} sent its temperature." },
  battery: { id: "page.home.live.battery", defaultMessage: "{node} sent its battery level." },
  co2: { id: "page.home.live.co2", defaultMessage: "{node} sent its CO₂ level." },
});

type Packet = { node: string; text: MessageDescriptor; value: number; unit: string; secondsAgo: number };

const packets: ReadonlyArray<Packet> = [
  { node: "sevilla-7", text: messages.temperature, value: 18.6, unit: "°C", secondsAgo: 2 },
  { node: "bilbao-3", text: messages.battery, value: 74, unit: "%", secondsAgo: 9 },
  { node: "zaragoza-4", text: messages.co2, value: 540, unit: "ppm", secondsAgo: 16 },
];

export function LandingLive(): ReactElement {
  const { formatMessage, formatNumber, formatRelativeTime } = useIntl();
  return (
    <LandingSection
      heading={<FormattedMessage id="page.home.live.heading" defaultMessage="See your live data in two clicks." />}
      lead={
        <FormattedMessage
          id="page.home.live.lead"
          defaultMessage="Follow the packets from your nodes in real time, and read what each one says as it arrives."
        />
      }
    >
      <ul className="landing-plate overflow-hidden">
        {packets.map(({ node, text, value, unit, secondsAgo }) => (
          <li key={node} className="landing-packet not-first:border-t">
            <span className="landing-packet-value">{`${formatNumber(value)} ${unit}`}</span>
            <span className="landing-packet-text">{formatMessage(text, { node })}</span>
            <span className="landing-note text-right text-text-secondary">
              {formatRelativeTime(-secondsAgo, "second", { style: "narrow" })}
            </span>
          </li>
        ))}
      </ul>
    </LandingSection>
  );
}
