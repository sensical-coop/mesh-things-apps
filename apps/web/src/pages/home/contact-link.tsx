import type { ReactNode } from "react";
import { LANDING_SECTIONS } from "@/lib/site";

/** Rich text value that links `<contact>` in a message to the contact section. */
export const contactLink = {
  contact: (chunks: ReactNode) => (
    <a href={`#${LANDING_SECTIONS.contact}`} className="landing-inline-link">
      {chunks}
    </a>
  ),
};
