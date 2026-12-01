import type { OwnerProfile } from "@mtt/contracts";
import { OWNER_ID } from "./fixtures-data.ts";

/** A verified member with no devices, as `GET /owners/me` sends it. */
export function ownerProfile(overrides: Partial<OwnerProfile> = {}): OwnerProfile {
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
    devices: [],
    ...overrides,
  };
}
