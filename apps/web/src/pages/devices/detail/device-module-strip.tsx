import type { DeviceRead, DeviceTelemetryVariant } from "@mtt/contracts";
import { isSilent } from "@mtt/domain/shared/silence";
import { cx } from "@mtt/ui/utils/cx";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { Flag } from "@/components/flag";
import { RelativeTime } from "@/components/relative-time";
import { COMPUTED_GROUP, moduleAnchorId } from "./device-detail";

export type DeviceModuleStripProps = {
  /** The dashboard's sections, in order: one chip each, so every chip lands somewhere. */
  sections: Array<{ key: string; title: string }>;
  modules: Array<DeviceTelemetryVariant>;
  device: Pick<DeviceRead, "reading_interval_seconds"> | undefined;
};

/**
 * A chip per dashboard section: the Telemetry modules this device sent, by their Meshtastic names, and
 * the computed outputs. MQTT never carries a node's module config, so this says what arrived, not what is on.
 */
export function DeviceModuleStrip({ sections, modules, device }: DeviceModuleStripProps): ReactElement | null {
  const { formatMessage } = useIntl();
  if (!sections.length) {
    return null;
  }

  return (
    <nav aria-label={formatMessage({ id: "page.devices.detail.modules.title", defaultMessage: "Detected modules" })}>
      <ul className="flex flex-wrap gap-2">
        {sections.map((section) => {
          // Blueprint outputs share the `computed:derived` variant and land in the one Computed section.
          const rows = modules.filter((row) =>
            section.key === COMPUTED_GROUP
              ? row.telemetry_variant.payload_kind === "computed:derived"
              : row.telemetry_variant.id === section.key,
          );
          const last = rows.reduce<DeviceTelemetryVariant | undefined>(
            (latest, row) => (!latest || (row.last_seen ?? "") > (latest.last_seen ?? "") ? row : latest),
            undefined,
          );
          return (
            <li key={section.key}>
              <button
                type="button"
                onClick={() =>
                  document
                    .getElementById(moduleAnchorId(section.key))
                    ?.scrollIntoView({ behavior: "smooth", block: "start" })
                }
                className={cx(
                  "inline-flex h-full items-center gap-2 rounded-full border border-separator-border py-1 ps-3 text-body-2-medium text-text-primary transition-colors hover:bg-background-secondary-default",
                  last?.last_seen ? "pe-1.5" : "pe-3",
                )}
              >
                {section.title}
                {/* Computed outputs carry no last_seen: no stamp, no live/silent claim. */}
                {last?.last_seen ? (
                  <>
                    <span className="text-caption-1-regular text-text-secondary">
                      <RelativeTime iso={last.last_seen} />
                    </span>
                    <Flag
                      on={
                        !isSilent(
                          last.last_seen,
                          device?.reading_interval_seconds ?? last.telemetry_variant.default_reading_interval_seconds,
                        )
                      }
                      yes={formatMessage({ id: "feature.device.silentBadge.live", defaultMessage: "Live" })}
                      no={formatMessage({ id: "feature.device.silentBadge.silent", defaultMessage: "Silent" })}
                      onColor="lime"
                      offColor="rose"
                    />
                  </>
                ) : null}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
