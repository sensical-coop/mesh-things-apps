import { cx } from "@mtt/ui/utils";
import type { ReactElement, ReactNode } from "react";

export type LandingSectionProps = {
  id?: string;
  heading: ReactNode;
  /** Sits under the heading. */
  lead?: ReactNode;
  /** Gives a long lead longer lines. */
  wideLead?: boolean;
  /** Puts the content beside the heading, or under it where there is no room. */
  split?: boolean;
  /** A full-width band: `inverse` is in the opposite theme, `stage` in the plates' grey. */
  band?: "inverse" | "stage";
  /** On a desktop it scrolls away slower than the page, so the next section slides over it. */
  parallax?: boolean;
  children: ReactNode;
};

const bandClass = { inverse: "landing-band theme-inverse", stage: "landing-stage" };

export function LandingSection({
  id,
  heading,
  lead,
  wideLead,
  split,
  band,
  parallax,
  children,
}: LandingSectionProps): ReactElement {
  return (
    <section id={id} className={cx(band && bandClass[band], parallax && "landing-parallax")}>
      <div className={cx("landing-wrap landing-section", split && "flex flex-wrap items-center gap-x-16 gap-y-10")}>
        <div className={cx("min-w-0", split && "flex-[1_1_360px] self-start")}>
          <h2 className="landing-h2 max-w-200">{heading}</h2>
          {lead ? (
            <p className={cx("landing-lead mt-4 text-text-secondary", wideLead ? "max-w-230" : "max-w-160")}>{lead}</p>
          ) : null}
        </div>
        <div className={split ? "min-w-0 flex-[1.7_1_560px]" : "landing-block"}>{children}</div>
      </div>
    </section>
  );
}
