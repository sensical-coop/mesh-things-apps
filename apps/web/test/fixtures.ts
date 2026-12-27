import type { OwnerRead } from "@mtt/contracts";
import { OWNER_ID } from "./fixtures-data.ts";

/** A verified member, as `GET /owners/me` sends it. */
export function ownerProfile(overrides: Partial<OwnerRead> = {}): OwnerRead {
  return {
    id: OWNER_ID,
    name: "Olu",
    email: "olu@example.test",
    is_superuser: false,
    is_staff: false,
    role: "member",
    is_active: true,
    email_verified_at: "2026-01-01T00:00:00Z",
    email_verification_sent_at: "2026-01-01T00:00:00Z",
    last_login: null,
    created_at: "2026-01-01T00:00:00Z",
    alarm_email_cooldown_seconds: null,
    status_alerts_enabled: true,
    source_rate_alerts_enabled: true,
    terms_accepted_version: null,
    terms_accepted_at: null,
    ...overrides,
  };
}

export const staffProfile = () => ownerProfile({ is_staff: true });
export const operatorProfile = () => ownerProfile({ role: "operator" });
export const superuserProfile = () => ownerProfile({ is_superuser: true, is_staff: true });

/** A UUID whose first digit says what it identifies and which is the `n`th, to tell kinds of records apart. */
export const uuidOf = (kind: number, n: number) => `${kind}0000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
