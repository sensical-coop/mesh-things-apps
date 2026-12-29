export const PROFILE_SECTIONS = ["account", "plan", "access", "notifications", "api-keys"] as const;
export type ProfileSection = (typeof PROFILE_SECTIONS)[number];
