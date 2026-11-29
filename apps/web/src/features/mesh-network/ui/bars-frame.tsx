import type { ReactElement } from "react";
import { ListFrame } from "@/components/list-frame";
import { RankedBars, type RankedBar } from "./ranked-bars";

export function BarsFrame({
  title,
  description,
  rows,
}: {
  title: string;
  description: string;
  rows: RankedBar[];
}): ReactElement {
  return (
    <ListFrame heading="h3" title={title} description={description}>
      <div className="p-4">
        <RankedBars rows={rows} label={title} />
      </div>
    </ListFrame>
  );
}
