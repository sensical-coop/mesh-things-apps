import { cx } from "@mtt/ui/utils";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import type { MessageDescriptor } from "react-intl";

type Point = { title: MessageDescriptor; text: MessageDescriptor };

/** Titled texts in columns, each under a line. `wide` puts two in a row at most. */
export function LandingPoints({
  points,
  wide = false,
}: {
  points: ReadonlyArray<Point>;
  wide?: boolean;
}): ReactElement {
  const { formatMessage } = useIntl();
  return (
    <ul className="landing-columns gap-x-10 gap-y-7" style={{ "--column": wide ? "440px" : "300px" }}>
      {points.map(({ title, text }) => (
        <li key={title.id} className="border-t pt-5.5">
          <h3 className="landing-h3">{formatMessage(title)}</h3>
          <p className={cx("landing-text mt-3.5", wide ? "max-w-120" : "max-w-90")}>{formatMessage(text)}</p>
        </li>
      ))}
    </ul>
  );
}
