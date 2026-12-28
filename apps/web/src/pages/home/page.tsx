import type { ReactElement } from "react";
import { LandingFooter } from "@/components/landing-footer";
import { LandingContact } from "./contact";
import { LandingDeploy } from "./deploy";
import { LandingFaq } from "./faq";
import { LandingFeatures } from "./features";
import { LandingHeader } from "./header";
import { LandingHero } from "./hero";
import { LandingLive } from "./live";
import { LandingMap } from "./map";
import { LandingMeshtastic } from "./meshtastic";
import { LandingPlans } from "./plans";
import { LandingPrinciples } from "./principles";
import { LandingReadings } from "./readings";
import { LandingSteps } from "./steps";

/** What it shows, why a mesh, how to start, how we work. */
export function LandingPage(): ReactElement {
  return (
    <div className="landing min-h-svh overflow-x-clip">
      <LandingHeader />
      <main>
        <LandingHero />
        <LandingReadings />
        <LandingMap />
        <LandingLive />
        <LandingFeatures />
        <LandingMeshtastic />
        <LandingDeploy />
        <LandingPlans />
        <LandingSteps />
        <LandingPrinciples />
        <LandingFaq />
        <LandingContact />
      </main>
      <LandingFooter />
    </div>
  );
}
