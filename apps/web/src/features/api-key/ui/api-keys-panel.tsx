import type { ApiKey } from "@mtt/contracts";
import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { DropdownMenuItem } from "@mtt/ui/vendor/shadcn/dropdown-menu";
import { RiAddLine, RiCalendarLine, RiDeleteBinLine, RiKey2Line, RiPriceTag3Line, RiTimeLine } from "@remixicon/react";
import { legacyCreateColumnHelper } from "@tanstack/react-table/legacy";
import { useMemo, useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { actionsColumn } from "@/components/actions-column";
import { DataTable } from "@/components/data-table";
import { DialogPresence } from "@/components/dialog-presence";
import { ListFrame } from "@/components/list-frame";
import { RowMenu } from "@/components/row-menu";
import { StateLabel } from "@/components/state-label";
import { useApiKeysQuery } from "@/features/api-key/queries";
import { CreateApiKeyDialog } from "@/features/api-key/ui/create-api-key-dialog";
import { RevokeApiKeyDialog } from "@/features/api-key/ui/revoke-api-key-dialog";
import { useFormatters } from "@/hooks/use-formatters";

const col = legacyCreateColumnHelper<ApiKey>();

export function ApiKeysPanel(): ReactElement {
  const { formatDate, formatMessage } = useIntl();
  const keys = useApiKeysQuery();
  const [creating, setCreating] = useState(false);
  const [keyToRevoke, setKeyToRevoke] = useState<ApiKey | null>(null);

  const columns = useMemo(
    () => [
      col.accessor("name", {
        header: formatMessage({ id: "feature.apiKey.columns.name", defaultMessage: "Name" }),
        size: 200,
        meta: { icon: RiPriceTag3Line },
        cell: (info) => <span className="wrap-anywhere text-text-primary">{info.getValue()}</span>,
      }),
      col.display({
        id: "key",
        header: formatMessage({ id: "feature.apiKey.columns.key", defaultMessage: "Key" }),
        meta: { icon: RiKey2Line },
        // Only the key's hash is stored, so there is nothing to reveal.
        cell: () => (
          <span className="text-text-tertiary">
            <span aria-hidden>••••••••••••</span>
            <span className="sr-only">{formatMessage({ id: "feature.apiKey.hidden", defaultMessage: "Hidden" })}</span>
          </span>
        ),
      }),
      col.accessor("created_at", {
        header: formatMessage({ id: "feature.apiKey.columns.created", defaultMessage: "Created" }),
        meta: { icon: RiCalendarLine },
        cell: (info) => (
          <span className="text-text-secondary tabular-nums">
            {formatDate(info.getValue(), { dateStyle: "medium" })}
          </span>
        ),
      }),
      // A key that never expires sorts after every date.
      col.accessor((row) => row.expires_at ?? "9999", {
        id: "expires_at",
        header: formatMessage({ id: "feature.apiKey.columns.expires", defaultMessage: "Expires" }),
        size: 200,
        meta: { icon: RiTimeLine },
        cell: (info) => <Expiry expiresAt={info.row.original.expires_at} />,
      }),
      col.display({
        id: "actions",
        ...actionsColumn(formatMessage),
        cell: ({ row }) => (
          <RowMenu name={row.original.name}>
            <DropdownMenuItem variant="destructive" onClick={() => setKeyToRevoke(row.original)}>
              <RiDeleteBinLine aria-hidden />
              {formatMessage({ id: "feature.apiKey.revoke", defaultMessage: "Revoke key" })}
            </DropdownMenuItem>
          </RowMenu>
        ),
      }),
    ],
    [formatDate, formatMessage],
  );

  return (
    <>
      <ListFrame
        heading="h2"
        title={formatMessage({ id: "feature.apiKey.title", defaultMessage: "API keys" })}
        description={formatMessage({
          id: "feature.apiKey.description",
          defaultMessage: "For scripts and services that use the REST API. Each can have its own key.",
        })}
        action={
          <Button type="button" size="xs" leadingIcon={RiAddLine} onClick={() => setCreating(true)}>
            {formatMessage({ id: "feature.apiKey.create", defaultMessage: "Create key" })}
          </Button>
        }
      >
        <DataTable
          id="api-keys"
          query={keys}
          loadError={formatMessage({ id: "feature.apiKey.loadError", defaultMessage: "API keys didn't load." })}
          data={keys.data}
          columns={columns}
          getRowId={(row) => row.id}
          empty={formatMessage({
            id: "feature.apiKey.empty",
            defaultMessage: "No API keys. Create one to use the REST API from a script.",
          })}
        />
      </ListFrame>
      <DialogPresence>{creating ? <CreateApiKeyDialog onClose={() => setCreating(false)} /> : null}</DialogPresence>
      <DialogPresence>
        {keyToRevoke ? <RevokeApiKeyDialog apiKey={keyToRevoke} onClose={() => setKeyToRevoke(null)} /> : null}
      </DialogPresence>
    </>
  );
}

function Expiry({ expiresAt }: { expiresAt: ApiKey["expires_at"] }): ReactElement {
  const { formatMessage } = useIntl();
  const { formatWhen } = useFormatters();
  if (!expiresAt) {
    return (
      <StateLabel tone="warning">
        {formatMessage({ id: "feature.apiKey.noExpiration", defaultMessage: "No expiration" })}
      </StateLabel>
    );
  }
  return Date.parse(expiresAt) <= Date.now() ? (
    <StateLabel title={formatWhen(expiresAt)}>
      {formatMessage({ id: "feature.apiKey.expired", defaultMessage: "Expired" })}
    </StateLabel>
  ) : (
    <span className="text-text-secondary tabular-nums">{formatWhen(expiresAt)}</span>
  );
}
