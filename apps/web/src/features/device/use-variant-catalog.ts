import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { useMe } from "@/features/auth/use-me";
import { variantTitle } from "./model";
import { deviceRepository } from "./repository";

type TelemetryVariantOption = { value: string; label: string };

/** Every telemetry variant any device has reported, and as filter options; empty for visitors, who can't read it. */
export function useVariantCatalog() {
  const { me } = useMe();
  const query = useQuery({ ...deviceRepository.variantCatalog(), enabled: me != null, retry: false });
  const options = useMemo<Array<TelemetryVariantOption>>(
    () =>
      (query.data ?? [])
        .map((variant) => ({ value: variant.id, label: variantTitle(variant) }))
        .sort((a, b) => a.label.localeCompare(b.label)),
    [query.data],
  );
  return { catalog: query.data, options };
}
