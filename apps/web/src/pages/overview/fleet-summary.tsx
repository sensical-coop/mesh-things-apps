import { cx } from "@mtt/ui/utils/cx";
import { RiBaseStationLine, RiPulseLine, RiStackLine } from "@remixicon/react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { Kpi } from "@/components/kpi/kpi";
import { kpiPlateClass } from "@/components/kpi/kpi-shell";
import { PanelFrame } from "@/components/panel-frame";
import { Sparkline } from "@/components/series/sparkline";
import { SkeletonBlock } from "@/components/skeleton-block";
import { devicePosition, isDeviceLive } from "@/features/device/model";
import { receptionPoints } from "@/features/mesh-network/model";
import { useMeshesStatsQueries } from "@/features/mesh-network/queries";
import { StatsSection } from "@/features/mesh-network/ui/stats-section";
import { FleetMap } from "@/features/mesh/ui/fleet-map";
import { useFormatters } from "@/hooks/use-formatters";
import { parseWindowMs } from "@/lib/time";
import type { Fleet } from "./issues";

function FleetKpis({ fleets, column }: { fleets: Array<Fleet>; column: boolean }): ReactElement {
  const { formatMessage, formatNumber } = useIntl();
  const { formatRatio } = useFormatters();
  const queries = useMeshesStatsQueries(fleets.map((fleet) => fleet.mesh.id));
  const dash = formatMessage({ id: "common.format.emDash", defaultMessage: "—" });
  /** A total says when meshes are missing from it. */
  const hint = (text: string | null, loaded: number) =>
    [
      loaded ? text : null,
      loaded < fleets.length
        ? formatMessage(
            {
              id: "page.overview.kpi.missing",
              defaultMessage: "{count, plural, one {# mesh didn't load} other {# meshes didn't load}}",
            },
            { count: fleets.length - loaded },
          )
        : null,
    ]
      .filter(Boolean)
      .join(" · ");

  const loaded = fleets.filter((fleet) => fleet.devices).length;
  // Blocked devices are silent on purpose, so they count on neither side.
  const devices = fleets.flatMap(({ devices: list, now }) =>
    (list ?? [])
      .filter((device) => device.is_allowed)
      .map((device) => ({ gateway: device.is_gateway, live: isDeviceLive(device, now) })),
  );
  const gateways = devices.filter((device) => device.gateway);
  const live = (list: typeof devices) => (loaded ? formatNumber(list.filter((device) => device.live).length) : dash);

  // All at once, so the total doesn't climb as the meshes answer.
  const pending = queries.some((query) => query.isPending && query.errorUpdateCount === 0);
  const stats = queries.flatMap((query) => query.data ?? []);
  const sum = (key: "packets" | "decoded_packets" | "rejected_packets") =>
    stats.reduce((total, row) => total + row.summary[key], 0);
  const packets = sum("packets");
  const readable = packets - sum("rejected_packets");
  const windowMs = stats[0] ? parseWindowMs(stats[0].window) : null;

  return (
    <div className={cx("grid gap-3 @2xl/page:grid-cols-3", column && "@5xl/page:grid-cols-1")} role="group">
      <Kpi
        className={kpiPlateClass}
        icon={RiPulseLine}
        label={formatMessage({ id: "page.overview.kpi.devices", defaultMessage: "Live devices" })}
        value={live(devices)}
        hint={hint(
          formatMessage(
            {
              id: "page.meshes.detail.devices.kpi.liveHint",
              defaultMessage: "of {total, plural, one {# device} other {# devices}}",
            },
            { total: devices.length },
          ),
          loaded,
        )}
      />
      <Kpi
        className={kpiPlateClass}
        icon={RiBaseStationLine}
        label={formatMessage({ id: "page.overview.kpi.gateways", defaultMessage: "Live gateways" })}
        value={live(gateways)}
        hint={hint(
          formatMessage(
            {
              id: "page.meshes.detail.devices.kpi.gatewaysHint",
              defaultMessage: "of {total, plural, one {# gateway} other {# gateways}}",
            },
            { total: gateways.length },
          ),
          loaded,
        )}
      />
      <Kpi
        className={kpiPlateClass}
        icon={RiStackLine}
        label={formatMessage({ id: "page.overview.kpi.packets", defaultMessage: "Packets in 24 hours" })}
        value={pending ? undefined : stats.length ? formatNumber(packets) : dash}
        hint={
          pending
            ? undefined
            : hint(
                formatMessage(
                  { id: "page.meshes.detail.overview.decodedHint", defaultMessage: "{decoded} decoded" },
                  { decoded: readable > 0 ? formatRatio(sum("decoded_packets") / readable) : dash },
                ),
                stats.length,
              )
        }
        chart={
          pending ? (
            <SkeletonBlock className="h-10" />
          ) : (
            <Sparkline
              points={receptionPoints(
                stats.flatMap((row) => row.traffic),
                windowMs,
              )}
              label={formatMessage({ id: "page.meshes.detail.network.signal.value", defaultMessage: "Receptions" })}
              windowMs={windowMs}
            />
          )
        }
      />
    </div>
  );
}

/** All the caller's meshes as one: how much of it is alive, what it sent in a day and where it is. */
export function FleetSummary({ fleets }: { fleets: Array<Fleet> }): ReactElement {
  const { formatMessage } = useIntl();
  const points = fleets.flatMap(({ devices }) =>
    (devices ?? []).flatMap((device) => {
      const position = devicePosition(device);
      return position ? [{ device, lng: position[0], lat: position[1] }] : [];
    }),
  );
  const hasMap = points.length > 0;

  return (
    <StatsSection
      title={formatMessage(
        {
          id: "page.overview.together",
          defaultMessage: "{total, plural, one {Your mesh} other {All your meshes}}",
        },
        { total: fleets.length },
      )}
    >
      <div className={cx("grid gap-3", hasMap && "@5xl/page:grid-cols-4")}>
        <FleetKpis fleets={fleets} column={hasMap} />
        {hasMap ? (
          <PanelFrame flush className="@5xl/page:col-span-3">
            <FleetMap points={points} className="h-88 grow" />
          </PanelFrame>
        ) : null}
      </div>
    </StatsSection>
  );
}
