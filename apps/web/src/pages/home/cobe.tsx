import { useTheme } from "@mtt/ui/hooks/use-theme";
import { Globe } from "@mtt/ui/vendor/magicui/globe";
import { useMemo } from "react";
import type { ReactElement } from "react";
import { landingGlobeNodes } from "./mesh";

const coral: [number, number, number] = [255 / 255, 73 / 255, 95 / 255];
const inkLight: [number, number, number] = [0.96, 0.96, 0.96];
/** #242930, the dark theme's plate. */
const inkDark: [number, number, number] = [0.14, 0.16, 0.19];
const glowLight: [number, number, number] = [1, 1, 1];

export function LandingCobe(): ReactElement {
  const theme = useTheme();
  const dark = theme === "dark";

  const config = useMemo(() => {
    const ink = dark ? inkDark : inkLight;
    const glow = dark ? inkDark : glowLight;
    return {
      width: 800,
      height: 800,
      devicePixelRatio: 2,
      phi: 5.85,
      theta: 0.42,
      dark: dark ? 1 : 0,
      diffuse: 0.4,
      mapSamples: 16_000,
      mapBrightness: dark ? 6 : 1.4,
      baseColor: ink,
      markerColor: coral,
      glowColor: glow,
      markers: landingGlobeNodes.map((node) => ({
        location: [node.lat, node.lng] as [number, number],
        size: node.gateway ? 0.035 : 0.015,
      })),
    };
  }, [dark]);

  return (
    <div className="pointer-events-none relative min-h-64 flex-1 overflow-hidden" aria-hidden>
      <div className="absolute top-0 left-1/2 aspect-square w-[min(120vw,52rem)] -translate-x-1/2 -translate-y-10">
        <Globe className="relative inset-auto size-full max-w-none" config={config} />
      </div>
    </div>
  );
}
