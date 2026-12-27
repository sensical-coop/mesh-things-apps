import type { Traceroute } from "@mtt/contracts";
import { useMemo, useState } from "react";
import { routeCoordinates } from "./model";
import type { LinkPair } from "./model";

/** One highlight at a time on the links map and graph: a traceroute or a single link. */
export function useTopologySelection(
  pairs: Array<LinkPair>,
  traceroutes: Array<Traceroute> | undefined,
  positions: Map<number, [number, number]>,
) {
  const [selected, setSelected] = useState<number | null>(null);
  const [selectedLink, setSelectedLink] = useState<string | null>(null);
  const chosen = traceroutes?.find((t) => t.id === selected) ?? null;
  const chosenLink = pairs.find((pair) => pair.key === selectedLink) ?? null;
  const highlighted = useMemo(
    () => chosen?.towards ?? (chosenLink ? [chosenLink.a, chosenLink.b] : []),
    [chosen, chosenLink],
  );
  return {
    selected,
    selectedLink,
    chosen,
    highlighted,
    route: highlighted.length ? routeCoordinates(highlighted, positions) : null,
    pickTrace: (id: number) => {
      setSelectedLink(null);
      setSelected((current) => (current === id ? null : id));
    },
    pickLink: (key: string) => {
      setSelected(null);
      setSelectedLink((current) => (current === key ? null : key));
    },
  };
}
