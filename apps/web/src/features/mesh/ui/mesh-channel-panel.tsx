import type { Mesh } from "@mtt/contracts";
import { RiKey2Line } from "@remixicon/react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { KpiPanel } from "@/components/kpi/kpi-panel";
import { SkeletonRows } from "@/components/skeleton-rows";
import { StatusCopy } from "@/components/status-copy";
import { PskReveal } from "./psk-reveal";

/** The channel name and its pre-shared key, which a node needs to join the mesh. */
export function MeshChannelPanel({
  mesh,
  pending,
  failed,
}: {
  mesh: Pick<Mesh, "channel_id" | "psk_b64"> | undefined;
  pending: boolean;
  failed: boolean;
}): ReactElement {
  const { formatMessage } = useIntl();

  return (
    <KpiPanel
      icon={RiKey2Line}
      label={formatMessage({ id: "page.meshes.detail.psk.title", defaultMessage: "Channel ID" })}
      className="bg-background-secondary-default"
    >
      {pending ? <SkeletonRows rows={1} /> : null}
      {failed ? (
        <StatusCopy>
          {formatMessage({
            id: "page.meshes.detail.psk.error",
            defaultMessage: "This mesh is not in the inventory, or the API is unreachable.",
          })}
        </StatusCopy>
      ) : null}
      {mesh ? (
        <>
          <p className="font-mono text-title-2-medium break-all text-text-primary">{mesh.channel_id}</p>
          <div className="flex flex-col gap-2">
            <p className="text-caption-1-regular text-text-tertiary">
              {formatMessage({ id: "page.meshes.detail.psk.key", defaultMessage: "Pre-shared key" })}
            </p>
            {mesh.psk_b64 ? (
              <PskReveal value={mesh.psk_b64} />
            ) : (
              <StatusCopy>
                {formatMessage({
                  id: "page.meshes.detail.psk.notVisible",
                  defaultMessage: "The pre-shared key isn't visible for this mesh.",
                })}
              </StatusCopy>
            )}
          </div>
        </>
      ) : null}
    </KpiPanel>
  );
}
