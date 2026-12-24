import type { DeviceRead } from "@mtt/contracts";
import { roundCoordinate } from "@mtt/domain/device/Coordinate";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { Map, MapControls, MapMarker, MarkerContent } from "@mtt/ui/vendor/mapcn/map";
import { Frame, FrameDescription, FrameHeader, FramePanel, FrameTitle } from "@mtt/ui/vendor/reui/frame";
import { RiMapPinLine } from "@remixicon/react";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { HintTooltip } from "@/components/hint-tooltip";
import { MapUnsupported } from "@/components/map-unsupported";
import { SkeletonRows } from "@/components/skeleton-rows";
import { StatusCopy } from "@/components/status-copy";
import { deviceTitle } from "@/features/device/model";
import type { LngLat } from "@/features/device/model";
import { deviceRepository } from "@/features/device/repository";
import { DeviceDot } from "@/features/device/ui/device-dot";
import { FollowPoint } from "@/features/device/ui/follow-point";
import { DeviceLocationSourceBadge } from "@/features/device/ui/location-source-badge";
import { DeviceMapPin } from "@/features/device/ui/map-pin";
import { PickOnClick } from "@/features/device/ui/pick-on-click";
import { formLevelMessage } from "@/lib/api-errors";
import { dialogActionsClass } from "@/lib/dialog-actions";

// Where the picker opens for a device that has never reported a position.
const WORLD_VIEW = { center: [0, 20] as [number, number], zoom: 1.5 };

export type DeviceLocationFrameProps = {
  device: DeviceRead | undefined;
  pending: boolean;
  canEdit: boolean;
};

export function DeviceLocationFrame({ device, pending, canEdit }: DeviceLocationFrameProps): ReactElement {
  const { formatMessage } = useIntl();
  const [draft, setDraft] = useState<LngLat | null>(null);
  const [editing, setEditing] = useState(false);
  const saved: LngLat | null =
    device?.latitude != null && device.longitude != null ? { lng: device.longitude, lat: device.latitude } : null;
  const pin = editing ? (draft ?? saved) : saved;
  const update = useMutation({
    ...deviceRepository.update(),
    onSuccess: () => {
      if (!device) {
        return;
      }
      stopEditing();
    },
  });

  function pick(point: LngLat) {
    setDraft({ lng: roundCoordinate(point.lng), lat: roundCoordinate(point.lat) });
  }

  function stopEditing() {
    setEditing(false);
    setDraft(null);
    update.reset();
  }

  function save() {
    if (!device || !draft) {
      return;
    }
    update.mutate({
      deviceUuid: device.uuid,
      data: { latitude: draft.lat, longitude: draft.lng },
    });
  }

  const label = device ? deviceTitle(device) : "";
  // Instructions stay visible while editing; the badge names the source of saved coordinates.
  const description = editing
    ? formatMessage({
        id: "feature.device.location.editHint",
        defaultMessage:
          "Click the map or drag the pin. Once saved, the position is set manually and the node's reported position is ignored.",
      })
    : null;
  const badge = device && saved ? <DeviceLocationSourceBadge overridden={device.location_overridden} /> : null;

  return (
    <Frame className="shadow-card">
      <FrameHeader className="flex flex-row items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <FrameTitle>
              {formatMessage({ id: "page.devices.detail.location.title", defaultMessage: "Location" })}
            </FrameTitle>
            {badge && device?.location_overridden ? (
              <HintTooltip
                hint={formatMessage({
                  id: "feature.device.location.manualHint",
                  defaultMessage: "Set by hand. The node's reported position is ignored.",
                })}
              >
                {badge}
              </HintTooltip>
            ) : (
              badge
            )}
          </div>
          {description ? <FrameDescription>{description}</FrameDescription> : null}
        </div>
        {device && canEdit && !editing ? (
          <Button
            type="button"
            size="xs"
            variant="secondary"
            leadingIcon={RiMapPinLine}
            className="shrink-0"
            onClick={() => setEditing(true)}
          >
            {saved
              ? formatMessage({ id: "feature.device.location.edit", defaultMessage: "Edit location" })
              : formatMessage({ id: "feature.device.location.set", defaultMessage: "Set location" })}
          </Button>
        ) : null}
      </FrameHeader>
      <FramePanel className="flex min-h-80 flex-1 flex-col gap-4">
        {pending ? (
          <div className="min-h-80 flex-1">
            <SkeletonRows rows={6} />
          </div>
        ) : null}
        {saved || editing ? (
          <div className="oa-arrive oa-squircle-inset min-h-80 flex-1 overflow-hidden">
            <Map
              center={saved ? [saved.lng, saved.lat] : WORLD_VIEW.center}
              zoom={saved ? 14 : WORLD_VIEW.zoom}
              unsupported={<MapUnsupported />}
              className="size-full min-h-80"
            >
              <MapControls
                showLocate={editing}
                onLocate={(coords) => pick({ lng: coords.longitude, lat: coords.latitude })}
              />
              {editing ? <PickOnClick onPick={pick} /> : <FollowPoint point={saved} />}
              {pin ? (
                <MapMarker longitude={pin.lng} latitude={pin.lat} draggable={editing} onDragEnd={pick}>
                  <MarkerContent>
                    {editing ? (
                      <DeviceDot
                        isGateway={device?.is_gateway ?? false}
                        size="md"
                        className="cursor-grab shadow-dropdown active:cursor-grabbing"
                      />
                    ) : (
                      <DeviceMapPin isGateway={device?.is_gateway ?? false} label={label} pulse />
                    )}
                  </MarkerContent>
                </MapMarker>
              ) : null}
            </Map>
          </div>
        ) : (
          !pending && (
            <StatusCopy>
              {formatMessage({
                id: "page.devices.detail.location.noCoordsToPlot",
                defaultMessage: "This device has no coordinates yet.",
              })}
            </StatusCopy>
          )
        )}
        {editing ? (
          <div className="flex flex-col gap-3">
            <p className="text-caption-1-regular text-text-secondary tabular-nums" aria-live="polite">
              {draft
                ? `${draft.lat}, ${draft.lng}`
                : formatMessage({
                    id: "feature.device.location.noDraft",
                    defaultMessage: "No new position picked yet.",
                  })}
            </p>
            {update.error ? (
              <StatusCopy>
                {formatMessage({ id: "feature.device.location.saveFailed", defaultMessage: "Location wasn't saved." })}
                {formLevelMessage(update.error) ? ` ${formLevelMessage(update.error)}` : ""}
              </StatusCopy>
            ) : null}
            <div className={dialogActionsClass}>
              <Button type="button" variant="secondary" size="small" onClick={stopEditing}>
                {formatMessage({ id: "feature.device.location.cancel", defaultMessage: "Cancel" })}
              </Button>
              <Button type="button" size="small" disabled={!draft || update.isPending} onClick={save}>
                {update.isPending
                  ? formatMessage({ id: "feature.device.location.saving", defaultMessage: "Saving" })
                  : formatMessage({ id: "feature.device.location.save", defaultMessage: "Save location" })}
              </Button>
            </div>
          </div>
        ) : null}
      </FramePanel>
    </Frame>
  );
}
