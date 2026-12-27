import { useQuery } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import { useIntl } from "react-intl";
import { authRepository } from "@/features/auth/repository";
import { useMe } from "@/features/auth/use-me";

type OwnerDirectory = ReturnType<typeof useMe> & {
  ownerName: (ownerId: string) => string;
  /** `ownerName`, marked "(me)" for the reader's own. */
  ownerLabel: (ownerId: string) => string;
};

/**
 * `useMe` plus every owner's name, for views that show who owns something.
 * Fetches the whole directory, so use `useMe` when names aren't shown.
 */
export function useOwnerDirectory(): OwnerDirectory {
  const { formatMessage } = useIntl();
  const self = useMe();
  const { me } = self;
  // Every verified owner can read the directory (id + name).
  const owners = useQuery({ ...authRepository.list(), enabled: me !== undefined });
  const namesById = useMemo(() => new Map((owners.data ?? []).map((owner) => [owner.id, owner.name])), [owners.data]);
  const ownerName = useCallback((ownerId: string) => namesById.get(ownerId) ?? ownerId, [namesById]);
  const ownerLabel = useCallback(
    (ownerId: string) =>
      ownerId === me?.id
        ? formatMessage({ id: "common.ownerColumn.me", defaultMessage: "{name} (me)" }, { name: ownerName(ownerId) })
        : ownerName(ownerId),
    [formatMessage, me?.id, ownerName],
  );

  return { ...self, ownerName, ownerLabel };
}
