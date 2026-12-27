import { TooltipProvider } from "@mtt/ui/vendor/shadcn/tooltip";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { expect, test } from "vitest";
import { HintTooltip } from "@/components/hint-tooltip";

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
