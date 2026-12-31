import type { ReactNode } from "react";
import { NewTabLink } from "@/components/new-tab-link";
import { CONTACT_URL } from "@/lib/site";

/** Rich text value that links `<contact>` in a message to the contact page. */
export const contactLink = {
  contact: (chunks: ReactNode) => (
    <NewTabLink href={CONTACT_URL} className="landing-inline-link">
      {chunks}
    </NewTabLink>
  ),
};
