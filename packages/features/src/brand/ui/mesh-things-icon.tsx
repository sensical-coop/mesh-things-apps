import { cx } from "@mtt/ui/utils";
import type { ReactElement } from "react";
import type { MeshThingsLogoProps } from "./mesh-things-logo";

/** The icon: black on light, white on dark. */
export function MeshThingsIcon({ className, base = "/" }: MeshThingsLogoProps): ReactElement {
  const size = { width: 1300, height: 1300 };
  return (
    <>
      <img
        {...size}
        alt=""
        src={`${base}brand/mesh-things-symbol-black.svg`}
        className={cx("size-auto max-w-none dark:hidden", className)}
      />
      <img
        {...size}
        alt=""
        src={`${base}brand/mesh-things-symbol-white.svg`}
        className={cx("hidden size-auto max-w-none dark:block", className)}
      />
    </>
  );
}
