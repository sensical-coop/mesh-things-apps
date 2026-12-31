import type { ReactElement, ReactNode } from "react";

type Point = { title: string; text: ReactNode };

/** Titled texts, each on its own plate. */
export function LandingPoints({ points }: { points: ReadonlyArray<Point> }): ReactElement {
  return (
    <ul className="landing-columns gap-4" style={{ "--column": "260px" }}>
      {points.map(({ title, text }) => (
        <li key={title} className="landing-plate landing-plate-padding">
          <h3 className="landing-h3">{title}</h3>
          <p className="landing-text mt-2 max-w-100 text-text-secondary">{text}</p>
        </li>
      ))}
    </ul>
  );
}
