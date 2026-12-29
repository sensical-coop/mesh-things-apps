import { cx } from "@mtt/ui/utils";
import type { ReactElement } from "react";

export type MeshThingsLogoProps = {
  /** Sets the width or the height; the other one follows. */
  className?: string;
  // The app's Vite BASE_URL; each app serves the SVGs from its public/brand.
  base?: string;
};

/** The one-line logo in a single colour: black on light, white on dark. */
export function MeshThingsLogo({ className, base = "/" }: MeshThingsLogoProps): ReactElement {
  const size = { width: 5558, height: 909 };
  return (
    <>
      <img
        {...size}
        alt=""
        src={`${base}brand/mesh-things-b.svg`}
        className={cx("size-auto max-w-none dark:hidden", className)}
      />
      <img
        {...size}
        alt=""
        src={`${base}brand/mesh-things-w.svg`}
        className={cx("hidden size-auto max-w-none dark:block", className)}
      />
    </>
  );
}
