import type { AlarmRule } from "@mtt/contracts";
import { formatUnit } from "@mtt/domain/measurement/unit";
import { useIntl } from "react-intl";
import { useFormatters } from "@/hooks/use-formatters";

/** What makes a rule alert, in words: "Above 40 °C". */
export function useRuleCondition(): (rule: AlarmRule) => string {
  const { formatMessage, formatNumber } = useIntl();
  const { formatSecondsAsHms } = useFormatters();
  return ({ detector, valid_min, valid_max, duration_seconds, measurement_type }) => {
    const unit = formatUnit(measurement_type?.native_unit);
    const number = (value: number) => formatNumber(value, { maximumFractionDigits: 20 });
    const reading = (value: number) => (unit ? `${number(value)} ${unit}` : number(value));
    const duration = formatSecondsAsHms(duration_seconds);
    switch (detector) {
      case "absence":
        return formatMessage(
          { id: "feature.alarm.condition.silent", defaultMessage: "Silent for {duration}" },
          { duration },
        );
      case "flat_value":
        return formatMessage(
          { id: "feature.alarm.condition.same", defaultMessage: "Same value for {duration}" },
          { duration },
        );
      case "completeness":
        return formatMessage({ id: "feature.alarm.condition.missing", defaultMessage: "Readings missing" });
      case "range":
        if (valid_min !== null && valid_max !== null) {
          return formatMessage(
            { id: "feature.alarm.condition.outside", defaultMessage: "Outside {min} to {max}" },
            { min: number(valid_min), max: reading(valid_max) },
          );
        }
        return valid_max === null
          ? formatMessage(
              { id: "feature.alarm.condition.below", defaultMessage: "Below {min}" },
              { min: valid_min === null ? "" : reading(valid_min) },
            )
          : formatMessage(
              { id: "feature.alarm.condition.above", defaultMessage: "Above {max}" },
              { max: reading(valid_max) },
            );
    }
  };
}
