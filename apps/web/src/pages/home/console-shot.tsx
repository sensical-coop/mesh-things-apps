import { useTheme } from "@mtt/ui/hooks/use-theme";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";

/** A device's readings in the console, with sample data, in the page's language and theme and at the screen's size. */
export function ConsoleShot(): ReactElement {
  const { formatMessage, locale } = useIntl();
  const theme = useTheme();
  return (
    <div className="landing-plate overflow-hidden px-4 pt-4 sm:px-10 sm:pt-10">
      <picture>
        <source
          media="(width <= 600px)"
          srcSet={`/landing/console-390-${locale}-${theme}.webp`}
          width={780}
          height={1120}
        />
        <img
          src={`/landing/console-1280-${locale}-${theme}.webp`}
          width={2560}
          height={1280}
          loading="lazy"
          alt={formatMessage({
            id: "page.home.outputs.shotAlt",
            defaultMessage: "A sensor's readings in the console, with sample data",
          })}
          className="landing-shot w-full"
        />
      </picture>
    </div>
  );
}
