import { cx } from "@mtt/ui/utils";
import type { ReactElement, ReactNode } from "react";

export type LandingSectionProps = {
  id?: string;
  heading: ReactNode;
  /** Sits beside the heading, or under it where there is no room. */
  lead?: ReactNode;
  /** A full-width band in the opposite theme. */
  band?: boolean;
  className?: string;
  children: ReactNode;
};

export function LandingSection({ id, heading, lead, band, className, children }: LandingSectionProps): ReactElement {
  return (
    <section id={id} className={cx(band && "landing-band landing-inverse", className)}>
      <div className="landing-wrap landing-section">
        {lead ? (
          <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-6">
            <h2 className="landing-h2 max-w-235 min-w-0 flex-[1_1_560px]">{heading}</h2>
            <p className="landing-text flex-[0_1_340px]">{lead}</p>
          </div>
        ) : (
          <h2 className="landing-h2 max-w-275">{heading}</h2>
        )}
        <div className="landing-block">{children}</div>
      </div>
    </section>
  );
}
