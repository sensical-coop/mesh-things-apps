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
          id="page.home.readings.lead"
          defaultMessage="Mesh Things lets you keep control of your data and validate your readings on the fly. Define alarms, quality checks and real-time processing algorithms, and use the data in the console or in your own tools. We keep up with the Meshtastic development pace for you."
        />
      }
    >
      <LandingMap />
    </LandingSection>
  );
}
