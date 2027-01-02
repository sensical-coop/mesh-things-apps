import { MeshThingsWordmark } from "@mtt/features/brand/ui/mesh-things-wordmark";
import { useState } from "react";
import type { ReactElement } from "react";
import { BRAND_IMAGE, BRAND_NAME, BRAND_TEXT } from "../brand";

/** The console's logo, the same in the sidebar and the breadcrumb. The link around it carries its name. */
export function ConsoleBrand(): ReactElement {
  const [failed, setFailed] = useState(false);
  if (BRAND_IMAGE) {
    // Both are 80 px wide: the breadcrumb measures its crumbs before the image loads or fails.
    return failed ? (
      <span className="w-20 shrink-0 text-body-medium whitespace-nowrap text-text-primary">{BRAND_NAME}</span>
    ) : (
      <img
        src={BRAND_IMAGE}
        alt=""
        onError={() => setFailed(true)}
        className="h-4 w-20 shrink-0 object-contain object-left"
      />
    );
  }
  if (BRAND_TEXT) {
    return <span className="max-w-40 truncate text-body-medium text-text-primary">{BRAND_TEXT}</span>;
  }
  return <MeshThingsWordmark className="h-4 shrink-0 translate-y-px" />;
}
