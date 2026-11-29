/** Where an acceptance stands; `lapsed` means data is no longer stored until renewed. */
export const TermsStanding = {
  Ok: "ok",
  Expiring: "expiring",
  Outdated: "outdated",
  None: "none",
  Lapsed: "lapsed",
} as const;

export type TermsStanding = (typeof TermsStanding)[keyof typeof TermsStanding];
