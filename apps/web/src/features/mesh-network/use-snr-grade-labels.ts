import { useIntl } from "react-intl";
import { snrBands } from "./model";
import type { SnrGrade } from "./model";
import { useRadioFormat } from "./use-radio-format";

/** Each grade with where it starts, for a legend or a line across a chart. */
export function useSnrGradeLabels(limit: number): Record<SnrGrade, string> {
  const { formatMessage } = useIntl();
  const radio = useRadioFormat();
  const { good, weak } = snrBands(limit);
  return {
    good: formatMessage(
      { id: "page.devices.detail.links.goodFrom", defaultMessage: "Good from {snr}" },
      { snr: radio.snrDb(good) },
    ),
    fair: formatMessage({ id: "page.devices.detail.links.fair", defaultMessage: "Fair" }),
    weak: formatMessage(
      { id: "page.devices.detail.links.weakBelow", defaultMessage: "Weak below {snr}" },
      { snr: radio.snrDb(weak) },
    ),
  };
}
