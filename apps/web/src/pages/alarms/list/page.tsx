import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { RiAddLine, RiHistoryLine, RiListCheck3 } from "@remixicon/react";
import { parseAsString, parseAsStringLiteral, useQueryState } from "nuqs";
import { useMemo, useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { DialogPresence } from "@/components/dialog-presence";
import { LoadError } from "@/components/load-error";
import { PageTab } from "@/components/page-tab";
import { PageTabs } from "@/components/page-tabs";
import { SkeletonRows } from "@/components/skeleton-rows";
import { StatusCopy } from "@/components/status-copy";
import { ALARM_TABS } from "@/features/alarm/model";
import { useMeshAlarmRulesQuery } from "@/features/alarm/queries";
import { AlarmRuleDialog } from "@/features/alarm/ui/alarm-rule-dialog";
import { useMe } from "@/features/auth/use-me";
import { CONSOLE_PAGES } from "@/features/console/pages";
import { canEditMesh, meshTitle } from "@/features/mesh/model";
import { useMeshDevicesQuery, useMeshesQuery } from "@/features/mesh/queries";
import { MeshPicker } from "@/features/mesh/ui/mesh-picker";
import { pageActionClass, pageHeadingClass } from "@/lib/page-heading";
import { AlarmHistory } from "./alarm-history";
import { ConfiguredAlarms } from "./configured-alarms";

const TAB_ICONS = { history: RiHistoryLine, configured: RiListCheck3 };

export function AlarmsPage(): ReactElement {
  const { formatMessage } = useIntl();
  const { me } = useMe();
  const [selected, setSelected] = useQueryState("mesh", parseAsString);
  const [tab, setTab] = useQueryState("tab", parseAsStringLiteral(ALARM_TABS).withDefault("history"));
  const [creating, setCreating] = useState(false);
  const meshes = useMeshesQuery();
  // Alarms are configuration, so public meshes someone else owns don't belong here.
  const editableMeshes = useMemo(
    () =>
      (meshes.data ?? [])
        .filter((mesh) => canEditMesh(mesh, me))
        .sort((a, b) => meshTitle(a).localeCompare(meshTitle(b))),
    [meshes.data, me],
  );
  const current = editableMeshes.find((mesh) => mesh.id === selected) ?? editableMeshes[0];
  const devices = useMeshDevicesQuery(current?.id);
  const rules = useMeshAlarmRulesQuery(current?.id);
  const meshesLoading = meshes.isPending || !me;
  const tabLabels = {
    history: formatMessage({ id: "page.alarms.list.tabs.history", defaultMessage: "History" }),
    configured: formatMessage({ id: "page.alarms.list.tabs.configured", defaultMessage: "Configured" }),
  };

  return (
    <>
      <div className={pageHeadingClass}>
        <h1 className="min-w-0 text-title-2-semibold text-text-primary">{formatMessage(CONSOLE_PAGES.alarms.title)}</h1>
        {current ? (
          <div className={pageActionClass}>
            <MeshPicker meshes={editableMeshes} value={current.id} onChange={(meshId) => void setSelected(meshId)} />
            <Button
              type="button"
              size="xs"
              leadingIcon={RiAddLine}
              disabled={!devices.data?.length}
              onClick={() => {
                // Where the new alarm will show.
                void setTab("configured");
                setCreating(true);
              }}
            >
              {formatMessage({ id: "page.alarms.list.newAlarm", defaultMessage: "New alarm" })}
            </Button>
          </div>
        ) : null}
      </div>
      {meshesLoading ? <SkeletonRows rows={3} /> : null}
      <LoadError query={meshes}>
        {formatMessage({ id: "page.alarms.list.meshesError", defaultMessage: "Meshes didn't load." })}
      </LoadError>
      {!meshesLoading && meshes.data && !current ? (
        <StatusCopy>
          {formatMessage({
            id: "page.alarms.list.noMeshes",
            defaultMessage: "No meshes of yours yet. Alarms are set on the devices of a mesh you own.",
          })}
        </StatusCopy>
      ) : null}
      {current ? (
        <PageTabs
          value={tab}
          onChange={(next) => void setTab(next)}
          tabs={ALARM_TABS.map((value) => ({ value, icon: TAB_ICONS[value], label: tabLabels[value] }))}
        >
          <PageTab value="history" className="mt-6 flex flex-col gap-6">
            <AlarmHistory key={current.id} meshId={current.id} devices={devices.data} rules={rules.data} />
          </PageTab>
          <PageTab value="configured" className="mt-6">
            <ConfiguredAlarms key={current.id} devices={devices} rules={rules} />
          </PageTab>
        </PageTabs>
      ) : null}
      <DialogPresence>
        {creating && devices.data ? (
          <AlarmRuleDialog devices={devices.data} onClose={() => setCreating(false)} />
        ) : null}
      </DialogPresence>
    </>
  );
}
