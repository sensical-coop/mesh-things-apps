import { useIntl } from "react-intl";

/** SNR, distances and hop counts as the network pages write them. */
export function useRadioFormat() {
  const { formatMessage, formatNumber } = useIntl();
  const decimal = (value: number) => formatNumber(value, { maximumFractionDigits: 1 });
  return {
    decimal,
    snrDb: (snr: number) =>
      formatMessage({ id: "page.devices.detail.links.snrValue", defaultMessage: "{snr} dB" }, { snr: decimal(snr) }),
    km: (km: number) =>
      formatMessage({ id: "page.meshes.detail.topology.kpi.km", defaultMessage: "{km} km" }, { km: decimal(km) }),
    hops: (count: number) =>
      formatMessage(
        {
          id: "page.meshes.detail.network.traceroutes.hops",
          defaultMessage: "{count, plural, =0 {Direct} one {# hop} other {# hops}}",
        },
        { count },
      ),
  };
}
