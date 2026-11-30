import { defineMessages, useIntl } from "react-intl";
import { humanize } from "@/lib/format";

// The alarm detectors `GET /detectors` lists; any other falls back to its name in words.
const NAMES = defineMessages({
  absence: { id: "detector.absence", defaultMessage: "Absence" },
  completeness: { id: "detector.completeness", defaultMessage: "Completeness" },
  flat_value: { id: "detector.flat_value", defaultMessage: "Flat value" },
  range: { id: "detector.range", defaultMessage: "Range" },
});

/** An alarm detector (`flat_value`) as the reader's language names it. */
export function useDetectorName(): (name: string) => string {
  const { formatMessage } = useIntl();
  return (name) => (Object.hasOwn(NAMES, name) ? formatMessage(NAMES[name as keyof typeof NAMES]) : humanize(name));
}
