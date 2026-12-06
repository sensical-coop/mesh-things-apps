import type { DeviceRead, MeshStatsResponse } from "@mtt/contracts";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@mtt/ui/vendor/shadcn/tabs";
import { useState } from "react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { ListFrame } from "@/components/list-frame";
import { GatewayPairsTable } from "./gateway-pairs-table";
import { GatewaysTable } from "./gateways-table";

const VIEWS = ["receptions", "overlap"] as const;
type View = (typeof VIEWS)[number];

/** The gateways in one plate: each one's receptions, or the packets pairs of them both heard. */
export function GatewaysFrame({
  stats,
  byUuid,
}: {
  stats: Pick<MeshStatsResponse, "gateways" | "gateway_pairs">;
  byUuid: Map<string, DeviceRead>;
}): ReactElement {
  const { formatMessage } = useIntl();
  const [view, setView] = useState<View>("receptions");

  return (
    <Tabs
      className="gap-0"
      value={view}
      onValueChange={(value) => {
        if ((VIEWS as ReadonlyArray<string>).includes(value as string)) {
          setView(value as View);
        }
      }}
    >
      <ListFrame
        heading="h3"
        title={formatMessage({ id: "page.meshes.detail.network.gateways.title", defaultMessage: "Gateways" })}
        description={
          view === "receptions"
            ? formatMessage({
                id: "page.meshes.detail.network.gateways.description",
                defaultMessage: "Direct receptions came with no hop. SNR and RSSI are means over the air.",
              })
            : formatMessage({
                id: "page.meshes.detail.network.overlap.hint",
                defaultMessage:
                  "Packets two gateways both heard, what part of each one's receptions they are, and how much stronger A heard them than B.",
              })
        }
        action={
          <TabsList className="bg-background-tertiary-default p-1">
            <TabsTrigger value="receptions" className="px-3 py-1">
              {formatMessage({
                id: "page.meshes.detail.network.gateways.tab.receptions",
                defaultMessage: "Receptions",
              })}
            </TabsTrigger>
            <TabsTrigger value="overlap" className="px-3 py-1">
              {formatMessage({ id: "page.meshes.detail.network.overlap.title", defaultMessage: "Overlap" })}
            </TabsTrigger>
          </TabsList>
        }
      >
        <TabsContent value="receptions">
          <GatewaysTable gateways={stats.gateways} byUuid={byUuid} />
        </TabsContent>
        <TabsContent value="overlap">
          <GatewayPairsTable
            pairs={stats.gateway_pairs}
            receptions={new Map(stats.gateways.map((row) => [row.node_id, row.receptions]))}
            byUuid={byUuid}
          />
        </TabsContent>
      </ListFrame>
    </Tabs>
  );
}
