import { useTheme } from "@mtt/ui/hooks/use-theme";
import { Globe } from "@mtt/ui/vendor/magicui/globe";
import { useMemo } from "react";
import type { ReactElement } from "react";
import { landingGlobeNodes } from "./mesh";

const coral: [number, number, number] = [255 / 255, 73 / 255, 95 / 255];
const inkLight: [number, number, number] = [0.96, 0.96, 0.96];
const inkDark: [number, number, number] = [0.13, 0.13, 0.14];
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
    <div className="pointer-events-none absolute inset-x-0 top-[42%] bottom-0 overflow-hidden" aria-hidden>
      <div className="absolute bottom-0 left-1/2 aspect-square w-[min(120vw,52rem)] origin-bottom -translate-x-1/2 translate-y-[28%]">
        <Globe className="relative inset-auto size-full max-w-none" config={config} />
      </div>
      <div className="absolute inset-x-0 top-0 h-24 bg-linear-to-b from-background-full to-transparent" />
    </div>
  );
}
