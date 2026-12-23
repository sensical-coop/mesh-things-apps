import { defineMessages, useIntl } from "react-intl";
import { humanize } from "@/lib/format";

// The algorithms `GET /algorithms` lists; any other falls back to its name in words.
const NAMES = defineMessages({
  absolute_humidity: { id: "algorithm.absolute_humidity", defaultMessage: "Absolute humidity" },
  dew_point: { id: "algorithm.dew_point", defaultMessage: "Dew point" },
  ec_sensor_ppb: { id: "algorithm.ec_sensor_ppb", defaultMessage: "Electrochemical sensor (ppb)" },
  linear_temperature_correction: {
    id: "algorithm.linear_temperature_correction",
    defaultMessage: "Linear temperature correction",
  },
  lookup_table: { id: "algorithm.lookup_table", defaultMessage: "Lookup table" },
  offset_scale: { id: "algorithm.offset_scale", defaultMessage: "Offset and scale" },
  ppb_to_ugm3: { id: "algorithm.ppb_to_ugm3", defaultMessage: "ppb to µg/m³" },
});

/** An algorithm (`dew_point`) as the reader's language names it. */
export function useAlgorithmName(): (name: string) => string {
  const { formatMessage } = useIntl();
  return (name) => (Object.hasOwn(NAMES, name) ? formatMessage(NAMES[name as keyof typeof NAMES]) : humanize(name));
}
