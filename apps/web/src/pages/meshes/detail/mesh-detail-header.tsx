import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { DropdownMenuItem } from "@mtt/ui/vendor/shadcn/dropdown-menu";
import { RiAddLine, RiDeleteBinLine, RiRouterLine, RiSettings3Line } from "@remixicon/react";
import { useMemo } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { AccessLabel } from "@/components/access-label";
import { DetailHeader } from "@/components/detail-header";
import { DetailItem } from "@/components/detail-item";
import { RelativeTime } from "@/components/relative-time";
import { RowMenu } from "@/components/row-menu";
import { SkeletonText } from "@/components/skeleton-text";
import { useOwnerDirectory } from "@/features/auth/use-owner-directory";
import { lastHeard } from "@/features/device/model";
import { meshTermsStanding, meshTitle } from "@/features/mesh/model";
import type { useMeshDevicesQuery, useMeshQuery } from "@/features/mesh/queries";
import { MeshKeyButton } from "@/features/mesh/ui/mesh-key-button";
import { MeshProtocolLabel } from "@/features/mesh/ui/mesh-protocol-label";
import { MeshProtocolNotice } from "@/features/mesh/ui/mesh-protocol-notice";
import { MeshSourceLabel } from "@/features/mesh/ui/mesh-source-label";
import { MeshStatusLabel } from "@/features/mesh/ui/mesh-status-label";
import { MeshTermsNotice } from "@/features/mesh/ui/mesh-terms-notice";
import { useMeshStatus } from "@/features/mesh/use-mesh-status";
import { useSourcesQuery } from "@/features/source/queries";
import { useMeshTermsQuery } from "@/features/terms/queries";
import { useTermsEnforced } from "@/features/terms/use-terms-enforced";

export function MeshDetailHeader({
  mesh,
  devices,
  title,
  canEdit,
  onRegister,
  onConnect,
  onEdit,
  onDelete,
}: {
  mesh: ReturnType<typeof useMeshQuery>;
  devices: ReturnType<typeof useMeshDevicesQuery>;
  title: string | undefined;
  canEdit: boolean;
  onRegister: () => void;
  /** Absent when the mesh's gateways don't use our broker. */
  onConnect: (() => void) | undefined;
  onEdit: () => void;
  onDelete: () => void;
}): ReactElement {
  const { formatMessage, formatDate } = useIntl();
  const { me, isOperator, ownerName } = useOwnerDirectory();
  const sources = useSourcesQuery(isOperator);
  const heard = useMemo(() => lastHeard(devices.data ?? []), [devices.data]);
  // A self-hosted instance asks for no terms: no chip, no notice.
  const termsEnforced = useTermsEnforced() === true;
  const meshTerms = useMeshTermsQuery(termsEnforced);
  const termsStanding =
    termsEnforced && mesh.data ? meshTermsStanding(mesh.data, meshTerms.data?.version, new Date()) : null;
  const statusOf = useMeshStatus();
  const meshState = mesh.data ? statusOf(mesh.data) : null;
  return (
    <>
      <DetailHeader
        title={title}
        badges={
          <>
            {meshState ? <MeshStatusLabel status={meshState} /> : null}
            {mesh.data ? <AccessLabel isPublic={Boolean(mesh.data.is_public)} /> : null}
          </>
        }
        refreshedAt={devices.dataUpdatedAt}
        actions={
          canEdit || mesh.data?.psk_b64 ? (
            <>
              {mesh.data?.psk_b64 ? <MeshKeyButton psk={mesh.data.psk_b64} /> : null}
              {canEdit ? (
                <>
                  {onConnect ? (
                    <Button type="button" size="xs" leadingIcon={RiRouterLine} onClick={onConnect}>
                      {formatMessage({ id: "feature.mesh.connectGateway.title", defaultMessage: "Connect a gateway" })}
                    </Button>
                  ) : null}
                  <RowMenu name={title ?? ""}>
                    <DropdownMenuItem onClick={onRegister}>
                      <RiAddLine aria-hidden />
                      {formatMessage({
                        id: "page.meshes.detail.registerGateway",
                        defaultMessage: "Add gateway manually",
                      })}
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={onEdit}>
                      <RiSettings3Line aria-hidden />
                      {formatMessage({ id: "page.meshes.list.edit", defaultMessage: "Edit mesh" })}
                    </DropdownMenuItem>
                    <DropdownMenuItem variant="destructive" onClick={onDelete}>
                      <RiDeleteBinLine aria-hidden />
                      {formatMessage({ id: "page.meshes.list.delete", defaultMessage: "Delete mesh" })}
                    </DropdownMenuItem>
                  </RowMenu>
                </>
              ) : null}
            </>
          ) : null
        }
      >
        {mesh.error ? null : (
          <>
            <DetailItem
              label={formatMessage({ id: "page.meshes.detail.lastActivity", defaultMessage: "Last activity" })}
              value={
                devices.isPending ? (
                  <SkeletonText className="w-24" />
                ) : heard ? (
                  <RelativeTime iso={heard} />
                ) : (
                  formatMessage({ id: "common.format.emDash", defaultMessage: "—" })
                )
              }
            />
            {!mesh.data || meshTitle(mesh.data) !== mesh.data.channel_id ? (
              <DetailItem
                label={formatMessage({ id: "page.meshes.detail.channelId", defaultMessage: "Channel ID" })}
                value={
                  mesh.data ? (
                    <span className="font-mono text-code break-all">{mesh.data.channel_id}</span>
                  ) : (
                    <SkeletonText className="w-24" />
                  )
                }
              />
            ) : null}
            {mesh.data?.protocol ? (
              <DetailItem
                label={formatMessage({ id: "page.devices.detail.identity.protocol", defaultMessage: "Protocol" })}
                value={<MeshProtocolLabel mesh={mesh.data} />}
              />
            ) : null}
            {mesh.data?.source_id ? (
              <DetailItem
                label={formatMessage({ id: "page.meshes.list.columns.source", defaultMessage: "Source" })}
                value={<MeshSourceLabel mesh={mesh.data} sources={sources.data ?? []} />}
              />
            ) : null}
            {mesh.data && me && mesh.data.owner_id !== me.id ? (
              <DetailItem
                label={formatMessage({ id: "page.meshes.list.columns.owner", defaultMessage: "Owner" })}
                value={ownerName(mesh.data.owner_id)}
              />
            ) : null}
            {termsEnforced && mesh.data?.terms_expires_at ? (
              <DetailItem
                label={formatMessage({ id: "page.meshes.detail.termsUntil", defaultMessage: "Terms until" })}
                value={formatDate(mesh.data.terms_expires_at, { dateStyle: "medium" })}
              />
            ) : null}
            <DetailItem
              label={formatMessage({ id: "page.meshes.detail.created", defaultMessage: "Created" })}
              value={
                mesh.data ? (
                  formatDate(mesh.data.created_at, { dateStyle: "medium" })
                ) : (
                  <SkeletonText className="w-24" />
                )
              }
            />
          </>
        )}
      </DetailHeader>
      {mesh.data && me && termsStanding ? (
        <MeshTermsNotice mesh={mesh.data} standing={termsStanding} canRenew={mesh.data.owner_id === me.id} />
      ) : null}
      {mesh.data && canEdit ? (
        <MeshProtocolNotice
          mesh={mesh.data}
          mismatched={(devices.data ?? []).filter((device) => device.protocol_mismatch).length}
          onChange={onEdit}
        />
      ) : null}
    </>
  );
}
