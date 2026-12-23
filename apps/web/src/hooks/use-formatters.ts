import { useLocale } from "@mtt/features/locale/use-locale";
import { useIntl } from "react-intl";
import {
  formatAxisTime,
  formatLastSeen,
  formatRatio,
  formatSecondsAsHms,
  formatValue,
  formatWhen,
  toRelative,
} from "@/lib/format";
import type { FormatLabels } from "@/lib/format";

export type Formatters = {
  formatWhen: (iso: string | null) => string;
  toRelative: (iso: string) => string | null;
  formatLastSeen: (iso: string | null) => string;
  formatAxisTime: (iso: string, spanMs: number) => string;
  formatValue: (value: unknown) => string;
  formatRatio: (value: number | null | undefined) => string;
  formatSecondsAsHms: (seconds: number | null | undefined) => string;
};

export function useFormatters(): Formatters {
  const [locale] = useLocale();
  const { formatMessage } = useIntl();

  const labels: FormatLabels = {
    neverSeen: formatMessage({ id: "common.format.neverSeen", defaultMessage: "Never seen" }),
    yes: formatMessage({ id: "common.format.yes", defaultMessage: "Yes" }),
    no: formatMessage({ id: "common.format.no", defaultMessage: "No" }),
    emDash: formatMessage({ id: "common.format.emDash", defaultMessage: "—" }),
    hourUnit: formatMessage({ id: "common.format.hourUnit", defaultMessage: "h" }),
    minuteUnit: formatMessage({ id: "common.format.minuteUnit", defaultMessage: "min" }),
    secondUnit: formatMessage({ id: "common.format.secondUnit", defaultMessage: "s" }),
  };

  return {
    formatWhen: (iso) => formatWhen(iso, locale, labels),
    toRelative: (iso) => toRelative(iso, locale),
    formatLastSeen: (iso) => formatLastSeen(iso, locale, labels),
    formatAxisTime: (iso, spanMs) => formatAxisTime(iso, spanMs, locale),
    formatValue: (value) => formatValue(value, locale, labels),
    formatRatio: (value) => formatRatio(value, locale, labels),
    formatSecondsAsHms: (seconds) => formatSecondsAsHms(seconds, labels),
  };
}
