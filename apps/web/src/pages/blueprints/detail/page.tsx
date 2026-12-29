import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { Frame, FrameDescription, FrameHeader, FramePanel, FrameTitle } from "@mtt/ui/vendor/reui/frame";
import { DropdownMenuItem } from "@mtt/ui/vendor/shadcn/dropdown-menu";
import { RiDeleteBinLine, RiSettings3Line } from "@remixicon/react";
import { notFound, useNavigate, useParams } from "@tanstack/react-router";
import { useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { AccessLabel } from "@/components/access-label";
import { DialogPresence } from "@/components/dialog-presence";
import { RowMenu } from "@/components/row-menu";
import { SkeletonRows } from "@/components/skeleton-rows";
import { SkeletonText } from "@/components/skeleton-text";
import { StatusCopy } from "@/components/status-copy";
import { useOwnerDirectory } from "@/features/auth/use-owner-directory";
import { canEditBlueprint, newestFirst } from "@/features/blueprint/model";
import { useBlueprintQuery, useBlueprintVersionsQuery } from "@/features/blueprint/queries";
import { BlueprintDetailsDialog } from "@/features/blueprint/ui/blueprint-details-dialog";
import { BlueprintDialog } from "@/features/blueprint/ui/blueprint-dialog";
import { DeleteBlueprintDialog } from "@/features/blueprint/ui/delete-blueprint-dialog";
import { VersionSummary } from "@/features/blueprint/ui/version-summary";
import { useBreadcrumbLabel } from "@/features/console/use-breadcrumb-label";
import { useFormatters } from "@/hooks/use-formatters";
import { isNotFoundError } from "@/lib/not-found";
import { pageActionClass, pageHeadingClass } from "@/lib/page-heading";
import { routes } from "@/router";

/** One blueprint and its versions, newest first. Versions are immutable: changing steps adds one. */
export function BlueprintPage(): ReactElement {
  const { formatMessage } = useIntl();
  const { formatWhen } = useFormatters();
  const navigate = useNavigate();
  const { blueprintId } = useParams({ from: routes.blueprint });
  const { me, ownerName } = useOwnerDirectory();
  const blueprint = useBlueprintQuery(blueprintId);
  const title =
    blueprint.data?.name ??
    (blueprint.isPending
      ? undefined
      : formatMessage({ id: "page.blueprint.fallbackTitle", defaultMessage: "Blueprint" }));
  useBreadcrumbLabel(title);
  if (isNotFoundError(blueprint.error)) {
    throw notFound();
  }
  const versions = useBlueprintVersionsQuery(blueprintId);
  const [editing, setEditing] = useState(false);
  const [addingVersion, setAddingVersion] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const row = blueprint.data;
  const editable = row !== undefined && canEditBlueprint(me, row);
  const newest = newestFirst(versions.data ?? []);

  return (
    <>
      <div className={pageHeadingClass}>
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <h1 className="min-w-0 text-title-2-semibold wrap-break-word text-text-primary">
            {title ?? <SkeletonText className="w-48" />}
          </h1>
          {row ? <AccessLabel isPublic={row.is_public} /> : null}
        </div>
        {row && editable ? (
          <div className={pageActionClass}>
            <Button type="button" size="xs" onClick={() => setAddingVersion(true)}>
              {formatMessage({ id: "page.blueprint.newVersion", defaultMessage: "New version" })}
            </Button>
            <RowMenu name={row.name}>
              <DropdownMenuItem onClick={() => setEditing(true)}>
                <RiSettings3Line aria-hidden />
                {formatMessage({ id: "page.blueprint.edit", defaultMessage: "Edit blueprint" })}
              </DropdownMenuItem>
              <DropdownMenuItem variant="destructive" onClick={() => setDeleting(true)}>
                <RiDeleteBinLine aria-hidden />
                {formatMessage({ id: "page.blueprint.delete", defaultMessage: "Delete blueprint" })}
              </DropdownMenuItem>
            </RowMenu>
          </div>
        ) : null}
      </div>
      {blueprint.error ? (
        <StatusCopy>
          {formatMessage({
            id: "page.blueprint.notFound",
            defaultMessage: "This blueprint doesn't exist, or it isn't yours and isn't public.",
          })}
        </StatusCopy>
      ) : null}
      {blueprint.isPending ? (
        <p className="mb-6 max-w-prose text-body-regular">
          <SkeletonText className="w-2/3" />
        </p>
      ) : null}
      {row ? (
        <p className="mb-6 max-w-prose text-body-regular text-text-secondary">
          {row.description ? `${row.description} ` : ""}
          {row.owner_id === null
            ? formatMessage({ id: "page.blueprint.ownerGone", defaultMessage: "Its owner deleted their account." })
            : row.owner_id === me?.id
              ? null
              : formatMessage(
                  { id: "page.blueprint.ownedBy", defaultMessage: "By {owner}." },
                  { owner: ownerName(row.owner_id) },
                )}
        </p>
      ) : null}
      <div className="flex flex-col gap-6">
        {versions.isPending ? (
          <Frame className="shadow-card">
            <FramePanel>
              <SkeletonRows />
            </FramePanel>
          </Frame>
        ) : null}
        {newest.map((version, index) => (
          <Frame key={version.number} className="shadow-card">
            <FrameHeader>
              <FrameTitle>
                {index === 0
                  ? formatMessage(
                      { id: "page.blueprint.version.latest", defaultMessage: "Version {number} (latest)" },
                      { number: version.number },
                    )
                  : formatMessage(
                      { id: "page.blueprint.version.title", defaultMessage: "Version {number}" },
                      { number: version.number },
                    )}
              </FrameTitle>
              <FrameDescription>
                {formatMessage(
                  {
                    id: "page.blueprint.version.meta",
                    defaultMessage: "{when}, {count, plural, =0 {no devices} one {# device} other {# devices}}",
                  },
                  { when: formatWhen(version.created_at), count: version.device_count },
                )}
                {version.notes ? ` · ${version.notes}` : ""}
              </FrameDescription>
            </FrameHeader>
            <FramePanel>
              <VersionSummary version={version} />
            </FramePanel>
          </Frame>
        ))}
      </div>
      <DialogPresence>
        {editing && row ? <BlueprintDetailsDialog blueprint={row} onClose={() => setEditing(false)} /> : null}
      </DialogPresence>
      <DialogPresence>
        {addingVersion && row ? <BlueprintDialog blueprint={row} onClose={() => setAddingVersion(false)} /> : null}
      </DialogPresence>
      <DialogPresence>
        {deleting && row ? (
          <DeleteBlueprintDialog
            blueprint={row}
            onClose={() => setDeleting(false)}
            onDeleted={() => navigate({ to: routes.blueprints })}
          />
        ) : null}
      </DialogPresence>
    </>
  );
}
