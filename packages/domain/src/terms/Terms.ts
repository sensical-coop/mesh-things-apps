import { DAY_MS } from "../shared/duration.ts";
import { TermsStanding } from "./status.ts";

/** Account terms at signup; mesh terms per mesh on the default broker; source and sink terms per source and sink. */
export type TermsKind = "account" | "mesh" | "source" | "sink";

export type TermsLocale = "en" | "es";

/** Mirrors REGISTRY__TERMS_RENEWAL_NOTICE_DAYS: how early a renewal is offered. */
const TERMS_RENEWAL_NOTICE_DAYS = 30;

/**
 * Where an acceptance stands (a mesh's, a source's, or an owner's account terms, which
 * never lapse). Paused or past its expiry is lapsed, whatever else.
 */
export function termsStanding(input: {
  acceptedVersion: string | null;
  expiresAt: string | null;
  pausedAt: string | null;
  currentVersion: string | undefined;
  now: Date;
}): TermsStanding {
  const expires = input.expiresAt ? new Date(input.expiresAt).getTime() : null;
  const now = input.now.getTime();
  if (input.pausedAt || (expires !== null && expires <= now)) {
    return TermsStanding.Lapsed;
  }
  if (!input.acceptedVersion) {
    return TermsStanding.None;
  }
  if (input.currentVersion && input.acceptedVersion !== input.currentVersion) {
    return TermsStanding.Outdated;
  }
  if (expires !== null && expires - now <= TERMS_RENEWAL_NOTICE_DAYS * DAY_MS) {
    return TermsStanding.Expiring;
  }
  return TermsStanding.Ok;
}
