import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { Popover, PopoverContent, PopoverTrigger } from "@mtt/ui/vendor/shadcn/popover";
import { RiKey2Line } from "@remixicon/react";
import type { ReactElement } from "react";
import { useIntl } from "react-intl";
import { PskReveal } from "./psk-reveal";

/** The channel's pre-shared key, which a node needs to join the mesh, behind a header button. */
export function MeshKeyButton({ psk }: { psk: string }): ReactElement {
  const { formatMessage } = useIntl();
  const title = formatMessage({ id: "page.meshes.detail.psk.title", defaultMessage: "Channel key" });

  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button type="button" size="small" variant="secondary" leadingIcon={RiKey2Line}>
            {title}
          </Button>
        }
      />
      <PopoverContent
        className="oa-squircle w-96 max-w-[calc(100vw-2rem)] gap-2 border border-separator-border bg-background-primary-default p-4 text-text-primary shadow-dropdown"
        align="end"
      >
        <p className="text-body-medium text-text-primary">{title}</p>
        <p className="text-caption-1-regular text-text-tertiary">
          {formatMessage({
            id: "page.meshes.detail.psk.hint",
            defaultMessage: "The pre-shared key a node needs to join this channel.",
          })}
        </p>
        <PskReveal value={psk} />
      </PopoverContent>
    </Popover>
  );
}
