import { cx } from "@mtt/ui/utils";
import type { ReactElement } from "react";

export type BrandMarkProps = {
  className?: string;
  /** The logo's square mark instead of its wordmark. */
  square?: boolean;
  // The app's Vite BASE_URL; each app serves the SVGs from its public/brand.
  base?: string;
};

export function BrandMark({ className, square = false, base = "/" }: BrandMarkProps): ReactElement {
  const kind = square ? "p-square" : "t";
  return (
    <>
      <img
        src={`${base}brand/snscl-b-${kind}.svg`}
        alt=""
        className={cx("w-auto dark:hidden", className ?? "h-3")}
        aria-hidden
      />
      <img
        src={`${base}brand/snscl-w-${kind}.svg`}
        alt=""
        className={cx("hidden w-auto dark:block", className ?? "h-3")}
        aria-hidden
      />
    </>
  );
}
