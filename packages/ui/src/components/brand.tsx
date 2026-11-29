import { cx } from "@mtt/ui/utils";
import type { ReactElement } from "react";

// base: the app's Vite BASE_URL; each app serves the SVGs from its public/brand.
export function BrandMark({ className, base = "/" }: { className?: string; base?: string }): ReactElement {
  return (
    <>
      <img src={`${base}brand/snscl-b-t.svg`} alt="" className={cx("w-auto dark:hidden", className ?? "h-3")} aria-hidden />
      <img src={`${base}brand/snscl-w-t.svg`} alt="" className={cx("hidden w-auto dark:block", className ?? "h-3")} aria-hidden />
    </>
  );
}
