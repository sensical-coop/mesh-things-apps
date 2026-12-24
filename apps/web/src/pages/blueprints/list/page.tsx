import type { PostprocessingBlueprint } from "@mtt/contracts";
import { DataTable } from "@mtt/ui/components/data-table";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import {
  RiAddLine,
  RiFileList3Line,
  RiFlowChart,
  RiHashtag,
  RiLock2Line,
  RiRouterLine,
  RiUserLine,
} from "@remixicon/react";
import { Link, useNavigate } from "@tanstack/react-router";
import { legacyCreateColumnHelper } from "@tanstack/react-table/legacy";
import { useMemo, useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { ListFrame } from "@/components/list-frame";
import { SkeletonRows } from "@/components/skeleton-rows";
import { useOwnerDirectory } from "@/features/auth/use-owner-directory";
import { useBlueprintsQuery } from "@/features/blueprint/queries";
import { BlueprintAccessChip } from "@/features/blueprint/ui/blueprint-access-chip";
import { BlueprintDialog } from "@/features/blueprint/ui/blueprint-dialog";
import { useAlgorithmName } from "@/hooks/use-algorithm-name";
import { useDataTableLabels } from "@/hooks/use-data-table-labels";
import { routes } from "@/router";

const col = legacyCreateColumnHelper<PostprocessingBlueprint>();

export function BlueprintsPage(): ReactElement {
  const { formatMessage, formatNumber } = useIntl();
  const algorithmName = useAlgorithmName();
  const navigate = useNavigate();
  const { meId, ownerName } = useOwnerDirectory();
  const blueprints = useBlueprintsQuery();
  const [creating, setCreating] = useState(false);
  const tableLabels = useDataTableLabels();

  const columns = useMemo(
    () => [
      col.accessor("name", {
        header: formatMessage({ id: "page.blueprints.list.columns.name", defaultMessage: "Blueprint" }),
        size: 220,
        meta: { icon: RiFileList3Line },
        cell: (info) => (
          <Link
            to={routes.blueprint}
            params={{ blueprintId: info.row.original.id }}
            className="oa-row-link rounded-full outline-hidden hover:text-accent-600 focus-visible:ring-2 focus-visible:ring-border-focus-ring"
          >
            {info.getValue()}
          </Link>
        ),
      }),
      col.accessor("is_public", {
        header: formatMessage({ id: "page.blueprints.list.columns.access", defaultMessage: "Access" }),
        meta: { icon: RiLock2Line },
        cell: (info) => <BlueprintAccessChip blueprint={info.row.original} />,
      }),
      col.accessor(
        ({ owner_id: ownerId }) => {
          if (ownerId === null) {
            return formatMessage({ id: "page.blueprints.list.ownerGone", defaultMessage: "Deleted account" });
          }
          return ownerId === meId
            ? formatMessage({ id: "page.blueprints.list.ownerYou", defaultMessage: "You" })
            : ownerName(ownerId);
        },
        {
          id: "owner",
          header: formatMessage({ id: "page.blueprints.list.columns.owner", defaultMessage: "Owner" }),
          meta: { icon: RiUserLine },
          cell: (info) => <span className="text-text-secondary">{info.getValue()}</span>,
        },
      ),
      col.accessor((row) => row.latest_version.number, {
        id: "version",
        header: formatMessage({ id: "page.blueprints.list.columns.version", defaultMessage: "Latest version" }),
        size: 160,
        meta: { icon: RiHashtag },
        cell: (info) => <span className="text-text-secondary tabular-nums">v{info.getValue()}</span>,
      }),
      col.accessor(
        (row) =>
          [...row.latest_version.steps]
            .sort((a, b) => a.order - b.order)
            .map((step) => algorithmName(step.function_name))
            .join(" → "),
        {
          id: "steps",
          header: formatMessage({ id: "page.blueprints.list.columns.steps", defaultMessage: "Steps" }),
          size: 260,
          meta: { icon: RiFlowChart },
          cell: (info) => <span className="text-caption-1-regular text-text-secondary">{info.getValue()}</span>,
        },
      ),
      col.accessor((row) => row.latest_version.device_count, {
        id: "devices",
        header: formatMessage({ id: "page.blueprints.list.columns.devices", defaultMessage: "Devices on latest" }),
        size: 210,
        meta: { icon: RiRouterLine, align: "end" },
        cell: (info) => <span className="text-text-secondary tabular-nums">{formatNumber(info.getValue())}</span>,
      }),
    ],
    [algorithmName, formatMessage, formatNumber, meId, ownerName],
  );

  return (
    <>
      <ListFrame
        title={formatMessage({ id: "page.blueprints.list.title", defaultMessage: "Blueprints" })}
        description={
          blueprints.error
            ? formatMessage({
                id: "page.blueprints.list.panel.error",
                defaultMessage: "Blueprints didn't load. Check your connection and try again.",
              })
            : formatMessage({
                id: "page.blueprints.list.panel.description",
                defaultMessage: "Attach a blueprint from the device page, where its inputs are wired and calibrated.",
              })
        }
        action={
          <Button type="button" size="small" leadingIcon={RiAddLine} onClick={() => setCreating(true)}>
            {formatMessage({ id: "page.blueprints.list.newBlueprint", defaultMessage: "New blueprint" })}
          </Button>
        }
      >
        {blueprints.isPending ? <SkeletonRows /> : null}
        {blueprints.error || blueprints.isPending ? null : (
          <DataTable
            id="blueprints"
            {...tableLabels}
            data={blueprints.data}
            columns={columns}
            getRowId={(row) => row.id}
            empty={formatMessage({
              id: "page.blueprints.list.none",
              defaultMessage: "No blueprints yet. Create one to compute new channels from your devices' readings.",
            })}
          />
        )}
      </ListFrame>
      {creating ? (
        <BlueprintDialog
          onClose={() => setCreating(false)}
          onSaved={(blueprintId) => void navigate({ to: routes.blueprint, params: { blueprintId } })}
        />
      ) : null}
    </>
  );
}
