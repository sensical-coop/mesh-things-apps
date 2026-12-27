import type { OwnerRead } from "@mtt/contracts";
import type { Role } from "@mtt/domain/authz/authz";
import { FrameHeader } from "@mtt/ui/vendor/reui/frame";
import type { ReactElement } from "react";
import { defineMessages, useIntl } from "react-intl";
import type { MessageDescriptor } from "react-intl";
import { StateLabel } from "@/components/state-label";
import { principalOf } from "@/features/auth/principal";
import { OwnerAvatar } from "@/features/auth/ui/owner-avatar";

const ROLES: Record<Role, MessageDescriptor> = defineMessages({
  owner: { id: "page.profile.role.owner", defaultMessage: "Member" },
  operator: { id: "page.profile.role.operator", defaultMessage: "Operator" },
  staff: { id: "page.profile.role.staff", defaultMessage: "Staff" },
  superuser: { id: "page.profile.role.superuser", defaultMessage: "Superuser" },
});

/** The account card's header: who is signed in, with which role, and since when. */
export function AccountHeading({ me }: { me: OwnerRead }): ReactElement {
  const { formatMessage, formatDate } = useIntl();
  const name = me.name || me.email;
  const role = principalOf(me)?.role;

  return (
    <FrameHeader className="flex-row items-center gap-3 py-3">
      <OwnerAvatar name={name} size="lg" />
      <div className="flex min-w-0 flex-col gap-0.5">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <h2 className="min-w-0 text-body-medium wrap-anywhere text-text-primary">{name}</h2>
          {role ? <StateLabel>{formatMessage(ROLES[role])}</StateLabel> : null}
        </div>
        <p className="text-caption-1-regular text-text-secondary">
          {formatMessage(
            { id: "page.profile.joined", defaultMessage: "Joined in {when}" },
            { when: formatDate(me.created_at, { month: "long", year: "numeric" }) },
          )}
        </p>
      </div>
    </FrameHeader>
  );
}
