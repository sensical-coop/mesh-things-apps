import type { ReactElement } from "react";
import { FormattedMessage } from "react-intl";
import { LANDING_SECTIONS } from "@/lib/site";
import { LandingMap } from "./map";
import { LandingSection } from "./section";

/** The first step of the page's story: the mesh connects. Readings and outputs follow. */
export function LandingFeatures(): ReactElement {
  return (
    <LandingSection
      id={LANDING_SECTIONS.features}
      split
      parallax
      heading={
        <FormattedMessage
          id="page.home.readings.heading"
          defaultMessage="Turn your mesh into a professional data system."
        />
      }
      lead={
        <FormattedMessage
          id="page.home.features.sources.text"
          defaultMessage="Receive traffic from your own MQTT broker and avoid changing your fleet."
        />
      }
    >
      <LandingMap />
    </LandingSection>
  );
}
