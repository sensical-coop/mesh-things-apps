import { cx } from "@mtt/ui/utils";
import type { ReactElement } from "react";

export type BrandMarkProps = {
  className?: string;
  // The app's Vite BASE_URL; each app serves the SVGs from its public/brand.
  base?: string;
};

export function BrandMark({ className, base = "/" }: BrandMarkProps): ReactElement {
  return (
    <>
      <img
        src={`${base}brand/snscl-b-t.svg`}
        alt=""
        className={cx("w-auto dark:hidden", className ?? "h-3")}
        aria-hidden
      />
      <img
        src={`${base}brand/snscl-w-t.svg`}
        alt=""
        className={cx("hidden w-auto dark:block", className ?? "h-3")}
        aria-hidden
      />
    </>
  );
}
