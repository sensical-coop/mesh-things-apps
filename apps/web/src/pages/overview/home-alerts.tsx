import { ExportFormat } from "@mtt/domain/export/status";
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@mtt/ui/vendor/reui/alert";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { RelativeTime } from "@/components/relative-time";
import { RouterButtonLink } from "@/components/router-button-link";
import { routes } from "@/router";
import { hasTime, ISSUE_ICONS, useIssueLabels } from "./issue-look";
import type { HomeIssue } from "./issues";

const VARIANTS = ["destructive", "warning", undefined] as const;

/** Where the issue is dealt with. */
function target({ kind, format, meshId }: HomeIssue) {
  if (kind === "exportFailed") {
    return format === ExportFormat.Parquet
      ? { to: routes.archive, search: { mesh: meshId } }
      : { to: routes.csvDownloads };
  }
  return { to: kind === "deletionSoon" || kind === "deletionOverdue" ? routes.dataDeletions : routes.sources };
}

/** What is wrong outside the meshes themselves: sources, deletions and downloads. */
export function HomeAlerts({ issues }: { issues: Array<HomeIssue> }): ReactElement | null {
  const { formatMessage } = useIntl();
  const labels = useIssueLabels();
  if (!issues.length) {
    return null;
  }
  return (
    <section
      aria-label={formatMessage({ id: "page.meshes.detail.attention.title", defaultMessage: "Needs attention" })}
      className="grid gap-2 @3xl/page:grid-cols-2"
    >
      {issues.map((issue) => {
        const Icon = ISSUE_ICONS[issue.kind];
        const label = labels[issue.kind];
        return (
          // No alert role: these are there when the page opens, and would all be read out at once.
          <Alert
            key={issue.id}
            role={undefined}
            variant={VARIANTS[issue.severity]}
            className="@3xl/page:last:odd:col-span-2"
          >
            <Icon aria-hidden="true" />
            <AlertTitle>
              <h2 className="inline">{label}</h2>
            </AlertTitle>
            <AlertDescription>
              <p className="wrap-anywhere">
                {issue.where}
                {hasTime(issue) ? (
                  <>
                    {" · "}
                    <RelativeTime iso={issue.at} />
                  </>
                ) : null}
              </p>
            </AlertDescription>
            <AlertAction>
              <RouterButtonLink
                {...target(issue)}
                size="2xs"
                variant="tonal"
                aria-label={formatMessage(
                  { id: "page.overview.openLabel", defaultMessage: "Open: {problem}, {where}" },
                  { problem: label, where: issue.where },
                )}
              >
                {formatMessage({ id: "page.overview.open", defaultMessage: "Open" })}
              </RouterButtonLink>
            </AlertAction>
          </Alert>
        );
      })}
    </section>
  );
}
