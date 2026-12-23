import { useMap } from "@mtt/ui/vendor/mapcn/map";
import { useEffect, useEffectEvent } from "react";
import type { LngLat } from "@/features/device/model";

export function PickOnClick({ onPick }: { onPick: (point: LngLat) => void }): null {
  const { map } = useMap();
  const pick = useEffectEvent(onPick);
  useEffect(() => {
    if (!map) {
      return;
    }
    const canvas = map.getCanvas();
    const handleClick = (event: { lngLat: LngLat }) => pick(event.lngLat);
    map.on("click", handleClick);
    canvas.style.cursor = "crosshair";
    return () => {
      map.off("click", handleClick);
      canvas.style.cursor = "";
    };
  }, [map]);
  return null;
}
