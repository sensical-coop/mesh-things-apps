export const PROFILE_SECTIONS = ["account", "plan", "access", "notifications"] as const;
export type ProfileSection = (typeof PROFILE_SECTIONS)[number];
