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
          id="page.home.features.heading"
          defaultMessage="Turn your mesh into a professional data system."
        />
      }
      lead={
        <FormattedMessage
          id="page.home.features.lead"
          defaultMessage="Connect the MQTT broker you already have, with no changes to your devices, or publish to ours. Mesh Things receives, decodes and stores every reading."
        />
      }
    >
      <LandingMap />
    </LandingSection>
  );
}
