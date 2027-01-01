import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { LandingFooter } from "@/components/landing-footer";
import { SkipLink } from "@/components/skip-link";
import { usePageMeta } from "@/lib/use-page-meta";
import { useSectionHash } from "@/lib/use-section-hash";
import { routes } from "@/router";
import { LandingContact } from "./contact";
import { LandingFaq } from "./faq";
import { LandingFeatures } from "./features";
import { LandingHeader } from "./header";
import { LandingHero } from "./hero";
import { LandingMeshtastic } from "./meshtastic";
import { LandingOutputs } from "./outputs";
import { LandingPlans } from "./plans";
import { LandingPrinciples } from "./principles";
import { LandingReadings } from "./readings";

export function LandingPage(): ReactElement {
  const { formatMessage } = useIntl();
  useSectionHash();
  usePageMeta({
    title: formatMessage({
      id: "page.home.meta.title",
      defaultMessage: "Mesh Things: data platform for Meshtastic sensor networks",
    }),
    description: formatMessage({
      id: "page.home.meta.description",
      defaultMessage:
        "Store, process and share the data from your Meshtastic sensor network. Open source, with a hosted service that is free for up to 5 devices.",
    }),
    path: routes.home,
  });
  return (
    <div className="landing min-h-svh overflow-x-clip">
      <SkipLink />
      <LandingHeader />
      <main id="main-content" tabIndex={-1} className="outline-hidden">
        <LandingHero />
        {/* The journey of a reading: the mesh, what Mesh Things does with it, and where it goes. */}
        <LandingFeatures />
        <LandingReadings />
        <LandingOutputs />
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
