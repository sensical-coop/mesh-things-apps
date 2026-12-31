import type { ReactNode } from "react";
import { NewTabLink } from "@/components/new-tab-link";
import { API_REPOSITORY, APPS_REPOSITORY } from "@/lib/site";

/** Rich text values that link `<platform>` and `<apps>` in a message to the two repositories. */
export const repositoryLinks = {
  platform: (chunks: ReactNode) => (
    <NewTabLink href={API_REPOSITORY} className="landing-inline-link">
      {chunks}
    </NewTabLink>
  ),
  apps: (chunks: ReactNode) => (
    <NewTabLink href={APPS_REPOSITORY} className="landing-inline-link">
      {chunks}
    </NewTabLink>
  ),
};
