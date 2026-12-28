import { Link } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { routes } from "@/router";
import { PixelCanvas } from "./pixel-canvas";
import { drawHeroBars } from "./pixels";

export function LandingHero(): ReactElement {
  const { formatMessage } = useIntl();
  return (
    <section className="landing-hero relative -mt-18 overflow-hidden pt-18">
      <PixelCanvas draw={drawHeroBars} animated className="absolute inset-0 size-full" />
      <div className="landing-hero-body landing-wrap relative flex flex-wrap items-start justify-between gap-8">
        <h1 className="landing-h1 max-w-225 min-w-0 flex-[1_1_560px]">
          {formatMessage({ id: "page.home.hero.title", defaultMessage: "Every sensor on your mesh in one place." })}
        </h1>
        <div className="flex flex-[0_1_320px] flex-col items-start gap-6">
          <p className="landing-text">
            {formatMessage({
              id: "page.home.hero.subtitle",
              defaultMessage:
                "Mesh Things collects the data from your Meshtastic® sensor network, and it runs on your own hardware or in the cloud.",
            })}
          </p>
          <Link to={routes.signup} className="landing-button">
            {formatMessage({ id: "page.home.hero.getStarted", defaultMessage: "Get started" })}
          </Link>
        </div>
      </div>
    </section>
  );
}
