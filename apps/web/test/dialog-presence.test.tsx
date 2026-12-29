import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import type { ReactElement } from "react";
import { expect, onTestFinished, test } from "vitest";
import { DialogPresence } from "@/components/dialog-presence";
import { Modal } from "@/components/modal";

function Rename({ mesh, onClose }: { mesh: string; onClose: () => void }): ReactElement {
  return (
    <Modal title={`Rename ${mesh}`} onClose={onClose}>
      <input aria-label="Name" />
    </Modal>
  );
}

function Page(): ReactElement {
  const [mesh, setMesh] = useState<string | null>(null);
  return (
    <>
      <button type="button" onClick={() => setMesh("Garden")}>
        Open
      </button>
      <DialogPresence>{mesh ? <Rename mesh={mesh} onClose={() => setMesh(null)} /> : null}</DialogPresence>
    </>
  );
}

test("a dialog keeps what it shows while it closes, and a reopening during the fade starts empty", async () => {
  let finishFade = () => {};
  const fade = new Promise<void>((resolve) => {
    finishFade = resolve;
  });
  Element.prototype.getAnimations = () => [{ finished: fade }] as never;
  onTestFinished(() => void Reflect.deleteProperty(Element.prototype, "getAnimations"));
  const user = userEvent.setup();
  render(<Page />);

  await user.click(screen.getByRole("button", { name: "Open" }));
  await user.type(await screen.findByRole("textbox", { name: "Name" }), "Allotment");
  await user.keyboard("{Escape}");
  expect(screen.getByRole("dialog", { name: "Rename Garden" })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Open", hidden: true }));
  expect(await screen.findByRole("textbox", { name: "Name" })).toHaveProperty("value", "");

  finishFade();
  expect(await screen.findByRole("dialog", { name: "Rename Garden" })).toBeTruthy();
});
