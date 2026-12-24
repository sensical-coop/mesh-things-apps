import { cx } from "@mtt/ui/utils/cx";
import { Link, useNavigate } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { PanelFrame } from "@/components/panel-frame";
import { RefreshedHint } from "@/components/refreshed-hint";
import { RouterButtonLink } from "@/components/router-button-link";
import { SkeletonRows } from "@/components/skeleton-rows";
import { SkeletonText } from "@/components/skeleton-text";
import { StatusCopy } from "@/components/status-copy";
import { useMe } from "@/features/auth/use-me";
import { isDeviceLive } from "@/features/device/model";
import { attentionRank, meshAttention, meshTitle } from "@/features/mesh/model";
import { useFleetsQueries, useMeshesQuery } from "@/features/mesh/queries";
import { MeshAttentionPanel } from "@/features/mesh/ui/mesh-attention-panel";
import type { DeviceFilter } from "@/features/mesh/ui/mesh-attention-panel";
import { pageActionClass, pageHeadingClass } from "@/lib/page-heading";
import { routes } from "@/router";

/** The console's home: each of the caller's own meshes with what is wrong on it, the worst first. */
export function OverviewPage(): ReactElement {
  const { formatMessage } = useIntl();
  const navigate = useNavigate();
  const { me } = useMe();
  const meshes = useMeshesQuery();
  const own = me ? (meshes.data ?? []).filter((mesh) => mesh.owner_id === me.id) : [];
  const queries = useFleetsQueries(own.map((mesh) => mesh.id));
  // All at once, so a slow mesh doesn't reorder the page under the reader.
  const pending = !me || meshes.isPending || queries.some((query) => query.isPending);
  const fleets = own
    .map((mesh, index) => {
      const { data: devices, dataUpdatedAt } = queries[index]!;
      // Unknown is worth a look, but after a gateway known to be down.
      const rank = devices ? attentionRank(meshAttention(devices, dataUpdatedAt)) : 1;
      return { mesh, devices, dataUpdatedAt, rank };
    })
    .sort((a, b) => a.rank - b.rank);
  const loaded = fleets.filter((fleet) => fleet.devices);
  const troubled = loaded.filter((fleet) => fleet.rank < 2).length;

  const showInTable = (meshId: string, filter: DeviceFilter) =>
    navigate({
      to: routes.mesh,
      params: { meshId },
      // The mesh page's filters read their URL keys as `operator:value`.
      search: Object.fromEntries(Object.entries(filter).map(([key, value]) => [key, `is:${value}`])),
      hash: "mesh-devices",
    });

  return (
    <>
      <div className={pageHeadingClass}>
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="text-title-2-semibold text-text-primary">
            {formatMessage({ id: "console.nav.home", defaultMessage: "Home" })}
          </h1>
          {!pending && loaded.length ? (
            <p className="text-body-regular text-text-secondary">
              {formatMessage(
                {
                  id: "page.overview.summary",
                  defaultMessage:
                    "{count, plural, one {# of your meshes needs attention.} other {# of your meshes need attention.} =0 {None of your meshes needs attention.}}",
                },
                { count: troubled },
              )}
            </p>
          ) : null}
        </div>
        {/* The oldest of them: the page is only as fresh as that. */}
        {!pending && loaded.length ? (
          <div className={pageActionClass}>
            <RefreshedHint at={Math.min(...loaded.map((fleet) => fleet.dataUpdatedAt))} />
          </div>
        ) : null}
      </div>
      {meshes.error && !meshes.data ? (
        <StatusCopy>
          {formatMessage({
            id: "page.overview.error",
            defaultMessage: "Your meshes didn't load. Check your connection to the API and try again.",
          })}
        </StatusCopy>
      ) : pending ? (
        <div className={cx("grid items-start gap-6", own.length !== 1 && "@4xl/page:grid-cols-2")} aria-hidden>
          {Array.from({ length: own.length || 2 }, (_, i) => (
            <PanelFrame key={i} title={<SkeletonText className="w-32" />}>
              <SkeletonRows />
            </PanelFrame>
          ))}
        </div>
      ) : own.length ? (
        <div className={cx("grid items-start gap-6", own.length > 1 && "@4xl/page:grid-cols-2")}>
          {fleets.map(({ mesh, devices, dataUpdatedAt }) => {
            const title = (
              <h2>
                <Link
                  to={routes.mesh}
                  params={{ meshId: mesh.id }}
                  className="rounded-full outline-hidden hover:text-accent-600 focus-visible:ring-2 focus-visible:ring-border-focus-ring"
                >
                  {meshTitle(mesh)}
                </Link>
              </h2>
            );
            if (!devices) {
              return (
                <PanelFrame key={mesh.id} title={title}>
                  <StatusCopy>
                    {formatMessage({
                      id: "page.overview.meshError",
                      defaultMessage: "This mesh's devices didn't load. They are asked for again every minute.",
                    })}
                  </StatusCopy>
                </PanelFrame>
              );
            }
            // Blocked devices are silent on purpose, so they count on neither side.
            const allowed = devices.filter((device) => device.is_allowed);
            return (
              <MeshAttentionPanel
                key={mesh.id}
                title={title}
                action={
                  allowed.length ? (
                    <span className="text-body-2-medium text-text-secondary tabular-nums">
                      {formatMessage(
                        { id: "page.overview.live", defaultMessage: "{live, number} of {total, number} live" },
                        {
                          live: allowed.filter((device) => isDeviceLive(device, dataUpdatedAt)).length,
                          total: allowed.length,
                        },
                      )}
                    </span>
                  ) : undefined
                }
                devices={devices}
                now={dataUpdatedAt}
                onShow={(filter) => void showInTable(mesh.id, filter)}
                brief
              />
            );
          })}
        </div>
      ) : (
        <div className="flex flex-col items-start gap-4">
          <StatusCopy>
            {formatMessage({
              id: "page.overview.none",
              defaultMessage: "You have no meshes yet. Create one, or open a public one, from the list of meshes.",
            })}
          </StatusCopy>
          <RouterButtonLink to={routes.meshes} size="small">
            {formatMessage({ id: "page.overview.toMeshes", defaultMessage: "Go to meshes" })}
          </RouterButtonLink>
        </div>
      )}
    </>
  );
}
