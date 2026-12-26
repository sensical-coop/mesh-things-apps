import { RiBaseStationLine, RiNodeTree, RiPulseLine, RiRouterLine } from "@remixicon/react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { Kpi } from "@/components/kpi/kpi";
import { kpiPlateClass } from "@/components/kpi/kpi-shell";
import type { Fleet } from "@/features/attention/model";
import { isDeviceLive } from "@/features/device/model";
import { useFormatters } from "@/hooks/use-formatters";

/** What the caller has, over all their meshes, and how much of it is live. */
export function FleetKpis({ fleets }: { fleets: Array<Fleet> }): ReactElement {
  const { formatMessage, formatNumber } = useIntl();
  const { formatRatio } = useFormatters();
  const all = fleets.flatMap(({ mesh, devices, now }) =>
    (devices ?? []).map((device) => ({
      meshId: mesh.id,
      gateway: device.is_gateway,
      // Blocked devices are silent on purpose, so they count on neither side.
      state: !device.is_allowed ? "blocked" : isDeviceLive(device, now) ? "live" : "silent",
    })),
  );
  const count = (list: typeof all) => {
    const of = (state: string) => list.filter((device) => device.state === state).length;
    return { live: of("live"), silent: of("silent"), blocked: of("blocked") };
  };
  const nodes = all.filter((device) => !device.gateway);
  const gateways = all.filter((device) => device.gateway);
  const { live, silent } = count(all);

  return (
    <div className="oa-arrive grid gap-3 @min-[22rem]/page:grid-cols-2 @min-[57rem]/page:grid-cols-4" role="group">
      <Kpi
        className={kpiPlateClass}
        icon={RiNodeTree}
        label={formatMessage({ id: "page.meshes.list.title", defaultMessage: "Meshes" })}
        value={formatNumber(fleets.length)}
        hint={formatMessage(
          {
            id: "page.overview.kpi.meshesHint",
            defaultMessage: "{live, number} with devices live",
          },
          { live: new Set(all.filter((device) => device.state === "live").map((device) => device.meshId)).size },
        )}
      />
      <Kpi
        className={kpiPlateClass}
        icon={RiRouterLine}
        label={formatMessage({ id: "page.overview.kpi.nodes", defaultMessage: "Nodes" })}
        value={formatNumber(nodes.length)}
        hint={formatMessage(
          {
            id: "page.overview.kpi.nodesHint",
            defaultMessage:
              "{live, number} live · {silent, number} silent{blocked, plural, =0 {} other { · # blocked}}",
          },
          count(nodes),
        )}
      />
      <Kpi
        className={kpiPlateClass}
        icon={RiBaseStationLine}
        label={formatMessage({ id: "page.meshes.detail.network.gateways.title", defaultMessage: "Gateways" })}
        value={formatNumber(gateways.length)}
        hint={formatMessage(
          {
            id: "page.overview.kpi.gatewaysHint",
            defaultMessage:
              "{live, number} live · {silent, number} silent{blocked, plural, =0 {} other { · # blocked}}",
          },
          count(gateways),
        )}
      />
      <Kpi
        className={kpiPlateClass}
        icon={RiPulseLine}
        label={formatMessage({ id: "page.overview.kpi.live", defaultMessage: "Live now" })}
        value={formatRatio(live + silent ? live / (live + silent) : null)}
        hint={formatMessage(
          {
            id: "page.overview.kpi.liveHint",
            defaultMessage: "{live, number} live · {silent, number} silent",
          },
          { live, silent },
        )}
        chart={
          live + silent ? (
            <div aria-hidden className="mt-1 flex h-1.5 gap-0.5">
              {live ? (
                <span className="grow-(--share) rounded-full bg-status-lime-fill" style={{ "--share": live }} />
              ) : null}
              {silent ? (
                <span className="grow-(--share) rounded-full bg-accent-500" style={{ "--share": silent }} />
              ) : null}
            </div>
          ) : null
        }
      />
    </div>
  );
}
