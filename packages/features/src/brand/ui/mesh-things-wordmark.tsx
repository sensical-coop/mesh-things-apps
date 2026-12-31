import { cx } from "@mtt/ui/utils";
import type { ReactElement } from "react";
import type { MeshThingsLogoProps } from "./mesh-things-logo";

/** The one-line logo without its icon: black on light, white on dark. */
export function MeshThingsWordmark({ className, base = "/" }: MeshThingsLogoProps): ReactElement {
  const size = { width: 4358, height: 909 };
  return (
    <>
      <img
        {...size}
        alt=""
        src={`${base}brand/mesh-things-wordmark-b.svg`}
        className={cx("size-auto max-w-none dark:hidden", className)}
      />
      <img
        {...size}
        alt=""
        src={`${base}brand/mesh-things-wordmark-w.svg`}
        className={cx("hidden size-auto max-w-none dark:block", className)}
      />
    </>
  );
}
