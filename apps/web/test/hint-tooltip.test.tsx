import { Button } from "@mtt/ui/vendor/boardui/base/buttons/button";
import { TooltipProvider } from "@mtt/ui/vendor/shadcn/tooltip";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { expect, test } from "vitest";
import { HintTooltip } from "@/components/hint-tooltip";
import { IconTooltip } from "@/components/icon-tooltip";

test("a tap opens a hint, since a touch screen has no hover", async () => {
  render(
    <TooltipProvider>
      <HintTooltip hint="Decimal: 42">!2a</HintTooltip>
    </TooltipProvider>,
  );
  const trigger = screen.getByText("!2a");
  fireEvent.pointerDown(trigger, { pointerType: "touch" });
  fireEvent.click(trigger);
  expect(await screen.findByText("Decimal: 42")).toBeTruthy();

  fireEvent.keyDown(document.body, { key: "Escape" });
  await waitFor(() => expect(screen.queryByText("Decimal: 42")).toBeNull());
});

test("an icon button keeps its name and action under its tooltip", () => {
  let clicks = 0;
  render(
    <TooltipProvider>
      <IconTooltip label="Edit mesh">
        <Button type="button" iconOnly aria-label="Edit mesh" onClick={() => clicks++} />
      </IconTooltip>
    </TooltipProvider>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Edit mesh" }));
  expect(clicks).toBe(1);
  expect(screen.queryByText("Edit mesh")).toBeNull();
});
