import { useMemo } from "react";
import { useIntl } from "react-intl";
import type { MeshProblem } from "./model";

/** What each problem is called, wherever it is listed or filtered by. */
export function useMeshProblemLabels(): Record<MeshProblem, string> {
  const { formatMessage } = useIntl();
  return useMemo(
    () => ({
      gatewaysDown: formatMessage({
        id: "page.meshes.detail.attention.gatewaysDown",
        defaultMessage: "Gateways down",
      }),
      wentQuiet: formatMessage({
        id: "page.meshes.detail.attention.wentQuiet",
        defaultMessage: "Went quiet today",
      }),
      mismatched: formatMessage({
        id: "page.meshes.detail.attention.mismatched",
        defaultMessage: "Other protocol",
      }),
      offPreset: formatMessage({
        id: "page.meshes.detail.attention.offPreset",
        defaultMessage: "Other modem preset",
      }),
      blocked: formatMessage({ id: "page.meshes.detail.attention.blocked", defaultMessage: "Blocked" }),
      longSilent: formatMessage({
        id: "page.meshes.detail.attention.longSilent",
        defaultMessage: "Silent for over a day",
      }),
    }),
    [formatMessage],
  );
}
