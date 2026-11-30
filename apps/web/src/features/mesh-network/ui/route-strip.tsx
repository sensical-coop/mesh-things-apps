import { cx } from "@mtt/ui/utils/cx";
import type { ReactElement } from "react";
import { snrStrength } from "../model";

/**
 * A traceroute as a row of stops: one dot per node, each hop brighter the better its SNR.
 * A route that never reached its target ends in a dashed hop to a hollow dot.
 */
export function RouteStrip({
  towards,
  snrs,
  complete,
  active,
  nodeName,
}: {
  towards: number[];
  snrs: (number | null)[];
  complete: boolean;
  active: boolean;
  nodeName: (node: number) => string;
}): ReactElement {
  const dot = active ? "bg-cyan-500" : "bg-foreground-icon-tertiary";
  return (
    <span className="flex items-center" aria-hidden>
      {towards.map((node, index) => {
        const snr = index > 0 ? snrs[index - 1] : undefined;
        return (
          <span key={`${node}-${index}`} className="flex items-center">
            {index > 0 ? (
              <span
                className={cx("h-0.5 w-4 rounded-full", snr == null ? "bg-separator-border" : active ? "bg-cyan-500" : "bg-accent-500")}
                style={snr == null ? undefined : { opacity: 0.3 + 0.7 * snrStrength(snr) }}
              />
            ) : null}
            <span
              title={nodeName(node)}
              className={cx("size-2 rounded-full", dot, (index === 0 || index === towards.length - 1) && "size-2.5")}
            />
          </span>
        );
      })}
      {complete ? null : (
        <>
          <span className="w-4 border-t-2 border-dashed border-separator-border" />
          <span className="size-2.5 rounded-full border-2 border-foreground-icon-tertiary" />
        </>
      )}
    </span>
  );
}
