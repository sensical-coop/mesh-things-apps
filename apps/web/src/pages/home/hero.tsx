import { Link } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { LANDING_SECTIONS } from "@/lib/site";
import { routes } from "@/router";
import { PixelCanvas } from "./pixel-canvas";
import { drawHeroBars } from "./pixels";

export function LandingHero(): ReactElement {
  const { formatMessage } = useIntl();
  return (
    <section className="landing-hero relative -mt-21 overflow-hidden pt-21">
      <PixelCanvas draw={drawHeroBars} animated className="absolute inset-0 size-full" />
      <div className="landing-hero-body landing-wrap relative">
        <h1 className="landing-h1 max-w-300">
          {formatMessage({
            id: "page.home.hero.title",
            defaultMessage: "The data solution for your mesh sensor networks.",
          })}
        </h1>
        <div className="mt-6 flex max-w-200 flex-col items-start gap-7 lg:mt-8">
          <p className="landing-lead">
            {formatMessage({
              id: "page.home.hero.subtitle",
              defaultMessage:
                "Mesh Things is an open data solution for your Meshtastic® sensor network. Carefully designed for anyone to use, because details do matter.",
            })}
          </p>
          <div className="flex flex-wrap gap-3">
            <Link to={routes.signup} className="landing-button landing-button-coral">
              {formatMessage({ id: "page.home.plans.start", defaultMessage: "Start for free" })}
            </Link>
            <a href={`#${LANDING_SECTIONS.readings}`} className="landing-button landing-button-outline">
              {formatMessage({ id: "page.home.hero.howItWorks", defaultMessage: "See how it works" })}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
