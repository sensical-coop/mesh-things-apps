import { cx } from "@mtt/ui/utils";
import type { ReactElement, ReactNode } from "react";

export type LandingSectionProps = {
  id?: string;
  heading: ReactNode;
  /** Sits under the heading. */
  lead?: ReactNode;
  /** Lets a long lead run as wide as the heading. */
  wideLead?: boolean;
  /** A full-width band in the opposite theme. */
  band?: boolean;
  className?: string;
  children: ReactNode;
};

export function LandingSection({
  id,
  heading,
  lead,
  wideLead,
  band,
  className,
  children,
}: LandingSectionProps): ReactElement {
  return (
    <section id={id} className={cx(band && "landing-band landing-inverse", className)}>
      <div className="landing-wrap landing-section">
        <h2 className="landing-h2 max-w-275">{heading}</h2>
        {lead ? <p className={cx("landing-lead mt-5 lg:mt-6", wideLead ? "max-w-275" : "max-w-200")}>{lead}</p> : null}
        <div className="landing-block">{children}</div>
      </div>
    </section>
  );
}
