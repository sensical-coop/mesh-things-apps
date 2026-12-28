import { cx } from "@mtt/ui/utils";
import type { ReactElement } from "react";

/** The one-line logo in a single colour: black on light, white on dark. The width comes from `className`. */
export function MeshThingsLogo({ className }: { className?: string }): ReactElement {
  const size = { width: 5558, height: 909 };
  return (
    <>
      <img {...size} alt="" src="/brand/mesh-things-b.svg" className={cx("h-auto dark:hidden", className)} />
      <img {...size} alt="" src="/brand/mesh-things-w.svg" className={cx("hidden h-auto dark:block", className)} />
    </>
  );
}
