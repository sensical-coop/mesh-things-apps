import type { ReactNode } from "react";
import { API_REPOSITORY, APPS_REPOSITORY } from "@/lib/site";

/** Rich text values that link `<platform>` and `<apps>` in a message to the two repositories. */
export const repositoryLinks = {
  platform: (chunks: ReactNode) => (
    <a href={API_REPOSITORY} className="landing-inline-link">
      {chunks}
    </a>
  ),
  apps: (chunks: ReactNode) => (
    <a href={APPS_REPOSITORY} className="landing-inline-link">
      {chunks}
    </a>
  ),
};
