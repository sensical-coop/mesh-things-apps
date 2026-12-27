import type { DeviceRead } from "@mtt/contracts";
import { useMemo } from "react";
import { useIntl } from "react-intl";
import type { FilterSpec } from "@/hooks/use-smart-filters";
import { deviceTitle } from "./model";
import { useKindLabels } from "./use-device-labels";
import { useVariantCatalog } from "./use-variant-catalog";

/** What each shared filter key reads off a device, for `matchesListQuery`. */
export function deviceFilterField(device: DeviceRead, field: string): string | Array<string> | undefined {
  switch (field) {
    case "label":
      return deviceTitle(device);
    case "is_gateway":
      return String(device.is_gateway);
    case "is_allowed":
      return String(device.is_allowed);
    case "telemetry_variant":
      return device.telemetry_variant_ids;
    default:
      return undefined;
  }
}

/** The filters both device tables share, under the URL keys that make a filtered link read the same on each. */
export function useDeviceFilterSpecs(): {
  label: FilterSpec;
  is_gateway: FilterSpec;
  is_allowed: FilterSpec;
  /** Empty until the catalog names a variant, and for visitors. */
  telemetry_variant: Array<FilterSpec>;
} {
  const { formatMessage } = useIntl();
  const kind = useKindLabels();
  const { options } = useVariantCatalog();
  return useMemo(
    () => ({
      label: {
        key: "label",
        urlKey: "label",
        label: formatMessage({ id: "page.devices.list.filters.label", defaultMessage: "Label" }),
        type: "text",
      },
      is_gateway: {
        key: "is_gateway",
        urlKey: "is_gateway",
        label: formatMessage({ id: "page.devices.list.filters.role", defaultMessage: "Role" }),
        type: "select",
        options: [
          { value: "true", label: kind.gateway },
          { value: "false", label: kind.node },
        ],
      },
      is_allowed: {
        key: "is_allowed",
        urlKey: "is_allowed",
        label: formatMessage({ id: "page.devices.list.filters.allowed", defaultMessage: "Allowed" }),
        type: "select",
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
              options,
            },
          ]
        : [],
    }),
    [formatMessage, kind.gateway, kind.node, options],
  );
}
