import {
  canDecideOperatorRequests as canDecide,
  canRequestOperator as canRequest,
} from "@mtt/domain/authz/authz";
import { OperatorRequestFilter, OperatorRequestStatus } from "@mtt/domain/operator-request/status";
import { principalOf } from "../auth/principal.ts";

type Me = Parameters<typeof principalOf>[0];

export function canRequestOperator(me: Me | undefined): boolean {
  return me ? canRequest(principalOf(me)) : false;
}

export function canDecideOperatorRequests(me: Me | undefined): boolean {
  return me ? canDecide(principalOf(me)) : false;
}

/** Pending, approved, rejected, then everything: the order the filter shows them. */
export const OPERATOR_REQUEST_STATUSES = [
  OperatorRequestStatus.Pending,
  OperatorRequestStatus.Approved,
  OperatorRequestStatus.Rejected,
  OperatorRequestFilter.All,
] as const;

export type OperatorRequestStatusFilter = (typeof OPERATOR_REQUEST_STATUSES)[number];
