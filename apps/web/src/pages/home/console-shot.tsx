import { useTheme } from "@mtt/ui/hooks/use-theme";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";

/** The console's device list with sample data, in the page's language and theme and at the screen's size. */
export function ConsoleShot(): ReactElement {
  const { formatMessage, locale } = useIntl();
  const theme = useTheme();
  return (
    <picture>
      <source
        media="(width <= 600px)"
        srcSet={`/landing/console-390-${locale}-${theme}.webp`}
        width={780}
        height={1000}
      />
      <img
        src={`/landing/console-1280-${locale}-${theme}.webp`}
        width={2560}
        height={1040}
        loading="lazy"
        alt={formatMessage({
          id: "page.home.features.shotAlt",
          defaultMessage: "The console's device list, with sample data",
        })}
        className="landing-shot w-full"
      />
    </picture>
  );
}
