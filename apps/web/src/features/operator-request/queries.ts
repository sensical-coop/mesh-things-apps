import type { OperatorRequestsListParams } from "@mtt/contracts";
import { useQuery } from "@tanstack/react-query";
import { operatorRequestRepository } from "./repository";

export function useOperatorRequestsQuery(params?: OperatorRequestsListParams, enabled = true) {
  return useQuery({ ...operatorRequestRepository.list(params), enabled });
}

export function useOperatorRequestQuery(requestId: string) {
  return useQuery(operatorRequestRepository.retrieve(requestId));
}
