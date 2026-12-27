import type { DeviceRead } from "@mtt/contracts";
import { useMemo } from "react";
import { useIntl } from "react-intl";
import type { FilterSpec } from "@/hooks/use-smart-filters";
import { deviceTitle } from "./model";
import { useKindLabels } from "./use-device-labels";
import { useVariantCatalog } from "./use-variant-catalog";

/** The filters both device tables share, under the URL keys that make a filtered link read the same on each. */
export function useDeviceFilterSpecs(): {
  label: FilterSpec<DeviceRead>;
  is_gateway: FilterSpec<DeviceRead>;
  is_allowed: FilterSpec<DeviceRead>;
  /** Empty until the catalog names a variant, and for visitors. */
  telemetry_variant: Array<FilterSpec<DeviceRead>>;
} {
  const { formatMessage } = useIntl();
  const kind = useKindLabels();
  const { options } = useVariantCatalog();
  return useMemo(
    () => ({
      label: {
        key: "label",
        label: formatMessage({ id: "page.devices.list.filters.label", defaultMessage: "Label" }),
        type: "text",
        read: deviceTitle,
      },
      is_gateway: {
        key: "is_gateway",
        label: formatMessage({ id: "page.devices.list.filters.role", defaultMessage: "Role" }),
        type: "select",
        read: (device) => String(device.is_gateway),
        options: [
          { value: "true", label: kind.gateway },
          { value: "false", label: kind.node },
        ],
      },
      is_allowed: {
        key: "is_allowed",
        label: formatMessage({ id: "page.devices.list.filters.allowed", defaultMessage: "Allowed" }),
        type: "select",
        read: (device) => String(device.is_allowed),
        options: [
          {
            value: "true",
            label: formatMessage({ id: "page.devices.list.filters.allowedTrue", defaultMessage: "Allowed" }),
          },
          {
            value: "false",
            label: formatMessage({ id: "page.devices.list.filters.allowedFalse", defaultMessage: "Blocked" }),
          },
        ],
      },
      telemetry_variant: options.length
        ? [
            {
              key: "telemetry_variant",
              urlKey: "telemetry",
              label: formatMessage({ id: "page.devices.list.filters.telemetry", defaultMessage: "Telemetry" }),
              type: "multiselect",
              read: (device) => device.telemetry_variant_ids,
              options,
            },
          ]
        : [],
    }),
    [formatMessage, kind.gateway, kind.node, options],
  );
}
