import type { DeviceRead } from "@mtt/contracts";
import { parseAsStringLiteral, useQueryState } from "nuqs";
import { useMemo } from "react";
import { useIntl } from "react-intl";
import { byRadioState, isDeviceLive, RADIO_FILTERS, silentFirst } from "@/features/device/model";
import { deviceFilterField, useDeviceFilterSpecs } from "@/features/device/use-device-filter-specs";
import { PROBLEM_FIELD } from "@/features/mesh/devices-link";
import { MESH_PROBLEMS } from "@/features/mesh/model";
import type { MeshAttention, MeshProblem } from "@/features/mesh/model";
import { useMeshProblemLabels } from "@/features/mesh/problem-look";
import { useSmartFilters } from "@/hooks/use-smart-filters";
import type { FilterSpec } from "@/hooks/use-smart-filters";
import { matchesFilters } from "@/lib/list-filter";

export type MeshDeviceRow = DeviceRead & { live: boolean };

/** The Devices tab's rows: ranked silent first, narrowed by its filters and its radio state, both kept in the URL. */
export function useMeshDeviceView(
  devices: Array<DeviceRead> | undefined,
  attention: MeshAttention | undefined,
  now: number,
) {
  const { formatMessage } = useIntl();
  const problemLabels = useMeshProblemLabels();
  const deviceSpecs = useDeviceFilterSpecs();
  const specs = useMemo<Array<FilterSpec>>(
    () => [
      deviceSpecs.label,
      deviceSpecs.is_gateway,
      deviceSpecs.is_allowed,
      {
        key: PROBLEM_FIELD,
        label: formatMessage({ id: "page.overview.columns.problem", defaultMessage: "Problem" }),
        type: "multiselect",
        options: MESH_PROBLEMS.map((value) => ({ value, label: problemLabels[value] })),
      },
      ...deviceSpecs.telemetry_variant,
    ],
    [deviceSpecs, problemLabels, formatMessage],
  );
  const filters = useSmartFilters({ specs });
  const problemsOf = useMemo(() => {
    const kinds = new Map<string, Array<MeshProblem>>();
    for (const kind of attention ? MESH_PROBLEMS : []) {
      for (const { uuid } of attention?.[kind] ?? []) {
        kinds.set(uuid, [...(kinds.get(uuid) ?? []), kind]);
      }
    }
    return kinds;
  }, [attention]);
  const ranked = useMemo<Array<MeshDeviceRow>>(
    () => silentFirst(devices ?? [], now).map((device) => ({ ...device, live: isDeviceLive(device, now) })),
    [devices, now],
  );
  const [radio, setRadio] = useQueryState("radio", parseAsStringLiteral(RADIO_FILTERS).withDefault("all"));
  const byRadio = byRadioState(
    ranked.filter((device) =>
      matchesFilters(
        (field) => (field === PROBLEM_FIELD ? (problemsOf.get(device.uuid) ?? []) : deviceFilterField(device, field)),
        filters.applied,
      ),
    ),
  );
  return { filters, radio, setRadio, ranked, byRadio };
}
