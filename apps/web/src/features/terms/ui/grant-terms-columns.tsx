import { TermsStanding } from "@mtt/domain/terms/status";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { RiFileTextLine, RiRefreshLine } from "@remixicon/react";
import { legacyCreateColumnHelper } from "@tanstack/react-table/legacy";
import type { IntlShape } from "react-intl";
import { grantTermsStanding } from "@/features/terms/model";
import type { GrantTermsRow } from "@/features/terms/model";
import { TermsStandingLabel } from "@/features/terms/ui/terms-standing-label";

/**
 * The Terms column (when the instance asks for terms) and the Renewal column (when a grant needs
 * renewing), for a list of sources or sinks. Only the operator who created a grant renews it.
 */
export function grantTermsColumns<Row extends GrantTermsRow & { created_by_id: string | null }>({
  enforced,
  showRenewal,
  version,
  meId,
  onRenew,
  formatMessage,
  formatDate,
}: {
  enforced: boolean;
  showRenewal: boolean;
  version: string | undefined;
  meId: string | undefined;
  onRenew: (row: Row) => void;
  formatMessage: IntlShape["formatMessage"];
  formatDate: IntlShape["formatDate"];
}) {
  const col = legacyCreateColumnHelper<Row>();
  return [
    ...(enforced
      ? [
          col.accessor((row) => row.terms_expires_at, {
            id: "terms",
            header: formatMessage({ id: "feature.terms.grant.terms", defaultMessage: "Terms" }),
            size: 160,
            meta: { icon: RiFileTextLine },
            cell: (info) => {
              const until = info.getValue();
              return (
                <span className="text-text-secondary">
                  {until
                    ? formatMessage(
                        { id: "feature.terms.grant.until", defaultMessage: "Until {when}" },
                        { when: formatDate(until, { dateStyle: "medium" }) },
                      )
                    : formatMessage({ id: "feature.terms.grant.noLimit", defaultMessage: "No time limit" })}
                </span>
              );
            },
          }),
        ]
      : []),
    ...(showRenewal
      ? [
          col.accessor((row) => grantTermsStanding(row, version) !== TermsStanding.Ok, {
            id: "renewal",
            header: formatMessage({ id: "feature.terms.grant.renewal", defaultMessage: "Renewal" }),
            size: 220,
            meta: { icon: RiRefreshLine },
            cell: ({ row: { original: row }, getValue }) =>
              getValue() ? (
                <span className="flex items-center gap-2 @max-xl/table:flex-wrap @max-xl/table:justify-end">
                  <TermsStandingLabel standing={grantTermsStanding(row, version)} />
                  {row.created_by_id === meId ? (
                    <Button type="button" size="xs" variant="secondary" onClick={() => onRenew(row)}>
                      {formatMessage({ id: "feature.terms.grant.renew", defaultMessage: "Renew" })}
                    </Button>
                  ) : null}
                </span>
              ) : null,
          }),
        ]
      : []),
  ];
}
