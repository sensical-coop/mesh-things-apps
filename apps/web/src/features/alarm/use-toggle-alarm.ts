import type { AlarmRule } from "@mtt/contracts";
import { useMutation } from "@tanstack/react-query";
import { alarmRepository } from "@/features/alarm/repository";

/** Pauses an active alarm, and resumes a paused one. */
export function useToggleAlarm(): { toggle: (rule: AlarmRule) => void; isPending: boolean; error: unknown } {
  const { mutate, isPending, error } = useMutation(alarmRepository.update());
  return {
    toggle: (rule) => mutate({ deviceUuid: rule.device_uuid, ruleId: rule.id, data: { is_enabled: !rule.is_enabled } }),
    isPending,
    error,
  };
}
