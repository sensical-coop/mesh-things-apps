import type { OwnerRead } from "@mtt/contracts";
import { cx } from "@mtt/ui/utils";
import { Link } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { defineMessages, useIntl } from "react-intl";
import type { MessageDescriptor } from "react-intl";
import { SkeletonText } from "@/components/skeleton-text";
import { StateLabel } from "@/components/state-label";
import { principalOf } from "@/features/auth/principal";
import { OwnerAvatar } from "@/features/auth/ui/owner-avatar";
import { CONSOLE_PAGES } from "@/features/console/pages";
import { useMeshesQuery } from "@/features/mesh/queries";
import { formatUrlFilter } from "@/lib/filter-url";

type Role = NonNullable<ReturnType<typeof principalOf>>["role"];

const ROLES: Record<Role, MessageDescriptor> = defineMessages({
  owner: { id: "page.profile.role.owner", defaultMessage: "Member" },
  operator: { id: "page.profile.role.operator", defaultMessage: "Operator" },
  staff: { id: "page.profile.role.staff", defaultMessage: "Staff" },
  superuser: { id: "page.profile.role.superuser", defaultMessage: "Superuser" },
});

// The padding only gives the focus ring room.
const countClass = "-m-1.5 flex flex-col gap-0.5 rounded-lg p-1.5";
const countLinkClass =
  "outline-hidden hover:underline hover:underline-offset-2 focus-visible:ring-2 focus-visible:ring-border-focus-ring";

/** The page's title: who is signed in, with which role and since when, and what they own. */
export function ProfileHeading({ me }: { me: OwnerRead }): ReactElement {
  const { formatMessage, formatDate } = useIntl();
  const name = me.name || me.email;
  const role = principalOf(me)?.role;

  return (
    <div className="mx-auto mb-6 flex max-w-3xl flex-wrap items-center justify-between gap-x-8 gap-y-4">
      <div className="flex min-w-0 items-center gap-4">
        <OwnerAvatar name={name} size="lg" />
        <div className="flex min-w-0 flex-col gap-0.5">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h1 className="min-w-0 text-title-1-semibold wrap-anywhere text-text-primary">{name}</h1>
            {role ? <StateLabel>{formatMessage(ROLES[role])}</StateLabel> : null}
          </div>
          <p className="text-body-regular text-text-secondary">
            {formatMessage(
              { id: "page.profile.joined", defaultMessage: "Joined in {when}" },
              { when: formatDate(me.created_at, { month: "long", year: "numeric" }) },
            )}
          </p>
        </div>
      </div>
      <OwnedCounts me={me} />
    </div>
  );
}

/** How many meshes and devices are the owner's. Each opens its list on those, as the lists also hold public ones. */
function OwnedCounts({ me }: { me: OwnerRead }): ReactElement | null {
  const { formatMessage, formatNumber } = useIntl();
  // The header's bell asks for the same list on every page.
  const meshes = useMeshesQuery();
  if (meshes.isError && !meshes.data) {
    return null;
  }
  const own = meshes.data?.filter((mesh) => mesh.owner_id === me.id);
  const counts = [
    {
      ...CONSOLE_PAGES.meshes,
      count: own?.length,
      search: { owner: formatUrlFilter({ operator: "is", values: [me.id] }) },
    },
    {
      ...CONSOLE_PAGES.devices,
      count: own?.reduce((total, mesh) => total + mesh.device_count, 0),
      search: { mesh_id: formatUrlFilter({ operator: "is_any_of", values: (own ?? []).map((mesh) => mesh.id) }) },
    },
  ];

  return (
    <div className="flex gap-8">
      {counts.map(({ to, title, count, search }) => {
        const content = (
          <>
            <span className="text-caption-1-regular text-text-secondary">{formatMessage(title)}</span>
            <span className="text-title-2-semibold text-text-primary tabular-nums">
              {count === undefined ? <SkeletonText className="w-8" /> : formatNumber(count)}
            </span>
          </>
        );
        return count ? (
          <Link key={to} to={to} search={search} className={cx(countClass, countLinkClass)}>
            {content}
          </Link>
        ) : (
          <div key={to} className={countClass}>
            {content}
          </div>
        );
      })}
    </div>
  );
}
