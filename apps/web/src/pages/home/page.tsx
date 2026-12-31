import type { ReactElement } from "react";
import { LandingFooter } from "@/components/landing-footer";
import { LandingContact } from "./contact";
import { LandingFaq } from "./faq";
import { LandingFeatures } from "./features";
import { LandingHeader } from "./header";
import { LandingHero } from "./hero";
import { LandingMeshtastic } from "./meshtastic";
import { LandingPlans } from "./plans";
import { LandingPrinciples } from "./principles";
import { LandingReadings } from "./readings";

export function LandingPage(): ReactElement {
  return (
    <div className="landing min-h-svh overflow-x-clip">
      <LandingHeader />
      <main>
        <LandingHero />
        <LandingReadings />
        <LandingFeatures />
        <LandingMeshtastic />
        <LandingPlans />
        <LandingPrinciples />
        <LandingFaq />
        <LandingContact />
      </main>
      <LandingFooter />
    </div>
  );
}
