import type { PostprocessingBlueprint } from "@mtt/contracts";
import { orderedSteps } from "@mtt/domain/blueprint/Blueprint";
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
import { useNavigate } from "@tanstack/react-router";
import { legacyCreateColumnHelper } from "@tanstack/react-table/legacy";
import { useMemo, useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { AccessLabel } from "@/components/access-label";
import { DataTable } from "@/components/data-table";
import { DialogPresence } from "@/components/dialog-presence";
import { ListFrame } from "@/components/list-frame";
import { RowLink } from "@/components/row-link";
import { useOwnerDirectory } from "@/features/auth/use-owner-directory";
import { useBlueprintsQuery } from "@/features/blueprint/queries";
import { BlueprintDialog } from "@/features/blueprint/ui/blueprint-dialog";
import { CONSOLE_PAGES } from "@/features/console/pages";
import { useAlgorithmName } from "@/hooks/use-algorithm-name";
import { routes } from "@/router";

const col = legacyCreateColumnHelper<PostprocessingBlueprint>();

export function BlueprintsPage(): ReactElement {
  const { formatMessage, formatNumber } = useIntl();
  const algorithmName = useAlgorithmName();
  const navigate = useNavigate();
  const { me, ownerName } = useOwnerDirectory();
  const blueprints = useBlueprintsQuery();
  const [creating, setCreating] = useState(false);

  const columns = useMemo(
    () => [
      col.accessor("name", {
        header: formatMessage({ id: "page.blueprints.list.columns.name", defaultMessage: "Blueprint" }),
        size: 220,
        meta: { icon: RiFileList3Line },
        cell: (info) => (
          <RowLink to={routes.blueprint} params={{ blueprintId: info.row.original.id }}>
            {info.getValue()}
          </RowLink>
        ),
      }),
      col.accessor("is_public", {
        header: formatMessage({ id: "page.blueprints.list.columns.access", defaultMessage: "Access" }),
        meta: { icon: RiLock2Line },
        cell: (info) => <AccessLabel isPublic={info.getValue()} />,
      }),
      col.accessor(
        ({ owner_id: ownerId }) => {
          if (ownerId === null) {
            return formatMessage({ id: "page.blueprints.list.ownerGone", defaultMessage: "Deleted account" });
          }
          return ownerId === me?.id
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
          orderedSteps(row.latest_version.steps)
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
    [algorithmName, formatMessage, formatNumber, me?.id, ownerName],
  );

  return (
    <>
      <ListFrame
        title={formatMessage(CONSOLE_PAGES.blueprints.title)}
        description={formatMessage({
          id: "page.blueprints.list.panel.description",
          defaultMessage: "Attach a blueprint from the device page, where its inputs are wired and calibrated.",
        })}
        action={
          <Button type="button" size="xs" leadingIcon={RiAddLine} onClick={() => setCreating(true)}>
            {formatMessage({ id: "page.blueprints.list.newBlueprint", defaultMessage: "New blueprint" })}
          </Button>
        }
      >
        <DataTable
          id="blueprints"
          query={blueprints}
          loadError={formatMessage({
            id: "page.blueprints.list.panel.error",
            defaultMessage: "Blueprints didn't load.",
          })}
          data={blueprints.data}
          columns={columns}
          getRowId={(row) => row.id}
          empty={formatMessage({
            id: "page.blueprints.list.none",
            defaultMessage: "No blueprints yet. Create one to compute new channels from your devices' readings.",
          })}
        />
      </ListFrame>
      <DialogPresence>
        {creating ? (
          <BlueprintDialog
            onClose={() => setCreating(false)}
            onSaved={(blueprintId) => void navigate({ to: routes.blueprint, params: { blueprintId } })}
          />
        ) : null}
      </DialogPresence>
    </>
  );
}
