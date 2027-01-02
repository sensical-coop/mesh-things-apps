import { useIntl } from "react-intl";

/** Formats an amount in euros, which the API sends as a decimal string, without cents when it has none. */
export function useEuros(): (amount: string | number) => string {
  const { formatNumber } = useIntl();
  return (amount) =>
    formatNumber(Number(amount), { style: "currency", currency: "EUR", trailingZeroDisplay: "stripIfInteger" });
}
