import {
  getSinksCreateMutationOptions,
  getSinksCredentialsCreateMutationOptions,
  getSinksDestroyMutationOptions,
  getSinksListQueryOptions,
  getSinksUpdateMutationOptions,
} from "@mtt/contracts/api";

export const sinkRepository = {
  list: getSinksListQueryOptions,
  create: getSinksCreateMutationOptions,
  update: getSinksUpdateMutationOptions,
  rotateCredentials: getSinksCredentialsCreateMutationOptions,
  destroy: getSinksDestroyMutationOptions,
};
