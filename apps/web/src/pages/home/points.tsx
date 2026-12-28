import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import type { MessageDescriptor } from "react-intl";

type Point = { title: MessageDescriptor; text: MessageDescriptor };

/** Titled texts in columns, each under a line. `numbered` makes them steps. */
export function LandingPoints({
  points,
  numbered = false,
}: {
  points: ReadonlyArray<Point>;
  numbered?: boolean;
}): ReactElement {
  const { formatMessage } = useIntl();
  const List = numbered ? "ol" : "ul";
  return (
    <List className="landing-columns gap-x-10 gap-y-7" style={{ "--column": "300px" }}>
      {points.map(({ title, text }, index) => (
        <li key={title.id} className="border-t pt-5.5">
          <h3 className="landing-h3 flex gap-4">
            {numbered ? <span className="text-text-secondary">{index + 1}</span> : null}
            <span>{formatMessage(title)}</span>
          </h3>
          <p className="landing-text mt-3.5 max-w-90">{formatMessage(text)}</p>
        </li>
      ))}
    </List>
  );
}
