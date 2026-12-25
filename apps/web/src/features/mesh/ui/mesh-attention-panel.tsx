import type { DeviceRead } from "@mtt/contracts";
import { DataTable } from "@mtt/ui/components/data-table";
import { RiAlertLine, RiInformationLine, RiRouterLine, RiTimeLine } from "@remixicon/react";
import { legacyCreateColumnHelper } from "@tanstack/react-table/legacy";
import { useMemo } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { ListFrame } from "@/components/list-frame";
import { RelativeTime } from "@/components/relative-time";
import { SkeletonRows } from "@/components/skeleton-rows";
import { StateLabel } from "@/components/state-label";
import { StatusCopy } from "@/components/status-copy";
import { deviceLastSeen } from "@/features/device/model";
import { DeviceNames } from "@/features/device/ui/device-names";
import { useDataTableLabels } from "@/hooks/use-data-table-labels";
import { MESH_PROBLEMS } from "../model";
import type { MeshAttention, MeshProblem } from "../model";
import { useMeshProblemLabels } from "../use-mesh-problem-labels";

type ProblemRow = { kind: MeshProblem; devices: Array<DeviceRead> };

const col = legacyCreateColumnHelper<ProblemRow>();

const TONES: Partial<Record<MeshProblem, "error" | "warning">> = {
  gatewaysDown: "error",
  wentQuiet: "warning",
  mismatched: "warning",
  offPreset: "warning",
};
/** The problems that are about when a device was last heard. */
const SILENT = new Set<MeshProblem>(["gatewaysDown", "wentQuiet", "longSilent"]);

export type MeshAttentionPanelProps = {
  /** Undefined while the devices load. */
  attention: MeshAttention | undefined;
  /** Lists a problem's devices. */
  onShow: (problem: MeshProblem) => void;
};

/** What is wrong with the mesh's devices, one row per problem, the worst first. */
export function MeshAttentionPanel({ attention, onShow }: MeshAttentionPanelProps): ReactElement {
  const { formatMessage } = useIntl();
  const tableLabels = useDataTableLabels();
  const labels = useMeshProblemLabels();
  const usualPreset = attention?.usualPreset;

  const hints = useMemo<Record<MeshProblem, string>>(
    () => ({
      gatewaysDown: formatMessage({
        id: "page.meshes.detail.attention.gatewaysDownHint",
        defaultMessage: "What only they hear doesn't reach the mesh.",
      }),
      wentQuiet: formatMessage({
        id: "page.meshes.detail.attention.wentQuietHint",
        defaultMessage: "Battery, range or switched off.",
      }),
      mismatched: formatMessage({
        id: "page.meshes.detail.attention.mismatchedHint",
        defaultMessage: "Some of their readings are lost or misread.",
      }),
      offPreset: formatMessage(
        {
          id: "page.meshes.detail.attention.offPresetHint",
          defaultMessage: "The rest, on {preset}, can't hear them.",
        },
        { preset: usualPreset ?? "" },
      ),
      blocked: formatMessage({
        id: "page.meshes.detail.attention.blockedHint",
        defaultMessage: "Their packets are dropped.",
      }),
      longSilent: formatMessage({
        id: "page.meshes.detail.attention.longSilentHint",
        defaultMessage: "On a public mesh, mostly nodes passing through.",
      }),
    }),
    [formatMessage, usualPreset],
  );

  const columns = useMemo(
    () => [
      col.accessor((row) => labels[row.kind], {
        id: "problem",
        enableSorting: false,
        header: formatMessage({ id: "page.overview.columns.problem", defaultMessage: "Problem" }),
        size: 230,
        meta: { icon: RiAlertLine },
        cell: ({ row: { original } }) => (
          <span className="flex items-center gap-2">
            <StateLabel tone={TONES[original.kind]}>
              <button
                type="button"
                className="oa-row-link cursor-pointer rounded-full outline-hidden hover:underline hover:underline-offset-2 focus-visible:ring-2 focus-visible:ring-border-focus-ring"
                onClick={() => onShow(original.kind)}
              >
                {labels[original.kind]}
              </button>
            </StateLabel>
            <span className="text-text-secondary">{original.devices.length}</span>
          </span>
        ),
      }),
      col.accessor((row) => (SILENT.has(row.kind) ? deviceLastSeen(row.devices[0]!) : null), {
        id: "last_seen",
        enableSorting: false,
        header: formatMessage({ id: "page.meshes.detail.devices.columns.lastSeen", defaultMessage: "Last seen" }),
        meta: { icon: RiTimeLine },
        cell: ({ row: { original } }) =>
          SILENT.has(original.kind) ? (
            <span className="text-text-secondary">
              <RelativeTime iso={deviceLastSeen(original.devices[0]!)} />
            </span>
          ) : null,
      }),
      col.accessor((row) => row.devices.length, {
        id: "devices",
        enableSorting: false,
        header: formatMessage({ id: "page.overview.columns.devices", defaultMessage: "Devices" }),
        size: 340,
        meta: { icon: RiRouterLine },
        cell: ({ row: { original } }) => <DeviceNames devices={original.devices} />,
      }),
      col.accessor((row) => hints[row.kind], {
        id: "meaning",
        enableSorting: false,
        header: formatMessage({ id: "page.meshes.detail.attention.meaning", defaultMessage: "What it means" }),
        size: 340,
        meta: { icon: RiInformationLine, card: false },
        cell: (info) => <span className="text-text-secondary">{info.getValue()}</span>,
      }),
    ],
    [formatMessage, labels, hints, onShow],
  );

  const rows = attention
    ? MESH_PROBLEMS.flatMap((kind) => (attention[kind].length ? [{ kind, devices: attention[kind] }] : []))
    : [];

  return (
    <ListFrame
      heading="h2"
      title={formatMessage({ id: "page.meshes.detail.attention.title", defaultMessage: "Needs attention" })}
    >
      {rows.length ? (
        <DataTable
          id="mesh-problems"
          {...tableLabels}
          data={rows}
          columns={columns}
          getRowId={(row) => row.kind}
          pageResetKey=""
        />
      ) : (
        <div className="px-5 py-4">
          {attention ? (
            <StatusCopy>
              {formatMessage({
                id: "page.meshes.detail.attention.none",
                defaultMessage: "Every gateway is on air and no node went quiet today.",
              })}
            </StatusCopy>
          ) : (
            <SkeletonRows rows={3} />
          )}
        </div>
      )}
    </ListFrame>
  );
}
