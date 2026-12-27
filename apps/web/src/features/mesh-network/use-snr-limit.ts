import type { DeviceRead } from "@mtt/contracts";
import { usualModemPreset } from "@/features/mesh/model";
import { useMeshDevicesQuery } from "@/features/mesh/queries";
import { snrLimit } from "./model";

/** The lowest SNR a device's radio decodes: by its own preset, or else the one most of its mesh is on. */
export function useSnrLimit(device: DeviceRead): number {
  const meshDevices = useMeshDevicesQuery(device.mesh_id);
  return snrLimit(device.modem_preset ?? usualModemPreset(meshDevices.data ?? []));
}
