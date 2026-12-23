// Spellings the measurement catalog seeds in ASCII, by unit token; any other token passes through.
const TOKENS: Record<string, string> = {
  deg: "°",
  degC: "°C",
  degF: "°F",
  pct: "%",
  percent: "%",
  um: "µm",
  ug: "µg",
  uR: "µR",
  m2: "m²",
  m3: "m³",
};

/** A catalog unit (`degC`, `ug/m3`) as it reads on screen (`°C`, `µg/m³`); unknown units are kept as given. */
export function formatUnit(unit: string | null | undefined): string {
  return unit ? unit.replaceAll(/[A-Za-z0-9]+/g, (token) => TOKENS[token] ?? token) : "";
}
