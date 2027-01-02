import type { OwnerPlan } from "@mtt/contracts";

/** The plan every account starts on. */
export const FREE = {
  code: "free",
  name: "Free",
  max_meshes: 1,
  max_active_devices: 5,
  max_sources: 0,
  max_sinks: 0,
  monthly_price: "0.00",
  yearly_price: "0.00",
  operator_monthly_price: null,
};

export function ownerPlan(overrides: Partial<OwnerPlan> = {}): OwnerPlan {
  return {
    plan: FREE,
    limits: { meshes: 1, active_devices: 5, sources: 0, sinks: 0 },
    usage: { meshes: 1, active_devices: 2, sources: 0, sinks: 0 },
    limits_enabled: true,
    unlimited: false,
    granted: false,
    granted_at: null,
    ends_at: null,
    ended_plan: null,
    readings_deletion: null,
    note: "",
    limit_hits: [],
    ...overrides,
  };
}
