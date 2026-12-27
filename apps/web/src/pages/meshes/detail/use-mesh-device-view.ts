import type { DeviceRead } from "@mtt/contracts";
import { parseAsStringLiteral, useQueryState } from "nuqs";
import { useMemo } from "react";
import { useIntl } from "react-intl";
import { byRadioState, deviceState, RADIO_FILTERS, silentFirst } from "@/features/device/model";
import type { DeviceState } from "@/features/device/model";
import { useDeviceFilterSpecs } from "@/features/device/use-device-filter-specs";
import { PROBLEM_FIELD } from "@/features/mesh/devices-link";
import { MESH_PROBLEMS } from "@/features/mesh/model";
import type { MeshAttention, MeshProblem } from "@/features/mesh/model";
import { useMeshProblemLabels } from "@/features/mesh/problem-look";
import { useSmartFilters } from "@/hooks/use-smart-filters";
import type { FilterSpec } from "@/hooks/use-smart-filters";

export type MeshDeviceRow = DeviceRead & { state: DeviceState };

/** The Devices tab's rows: ranked silent first, narrowed by its filters and its radio state, both kept in the URL. */
export function useMeshDeviceView(
  devices: Array<DeviceRead> | undefined,
  attention: MeshAttention | undefined,
  now: number,
) {
  const { formatMessage } = useIntl();
  const problemLabels = useMeshProblemLabels();
  const deviceSpecs = useDeviceFilterSpecs();
  const problemsOf = useMemo(() => {
    const kinds = new Map<string, Array<MeshProblem>>();
    for (const kind of attention ? MESH_PROBLEMS : []) {
      for (const { uuid } of attention?.[kind] ?? []) {
        kinds.set(uuid, [...(kinds.get(uuid) ?? []), kind]);
      }
    }
    return kinds;
  }, [attention]);
  const specs = useMemo<Array<FilterSpec<MeshDeviceRow>>>(
    () => [
      deviceSpecs.label,
      deviceSpecs.is_gateway,
      deviceSpecs.is_allowed,
      {
        key: PROBLEM_FIELD,
        label: formatMessage({ id: "page.overview.columns.problem", defaultMessage: "Problem" }),
        type: "multiselect",
        read: (row) => problemsOf.get(row.uuid) ?? [],
        options: MESH_PROBLEMS.map((value) => ({ value, label: problemLabels[value] })),
      },
      ...deviceSpecs.telemetry_variant,
    ],
    [deviceSpecs, problemsOf, problemLabels, formatMessage],
  );
  const filters = useSmartFilters({ specs });
  const ranked = useMemo<Array<MeshDeviceRow>>(
    () => silentFirst(devices ?? [], now).map((device) => ({ ...device, state: deviceState(device, now) })),
    [devices, now],
  );
  const [radio, setRadio] = useQueryState("radio", parseAsStringLiteral(RADIO_FILTERS).withDefault("all"));
  const byRadio = byRadioState(ranked.filter(filters.matches));
  return { filters, radio, setRadio, byRadio };
}
