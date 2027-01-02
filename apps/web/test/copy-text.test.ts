import { afterEach, expect, test } from "bun:test";
import { copyText } from "@/lib/copy-text";

const original = Object.getOwnPropertyDescriptor(navigator, "clipboard");

afterEach(() => {
  Reflect.deleteProperty(document, "execCommand");
  Reflect.deleteProperty(navigator, "clipboard");
  if (original) {
    Object.defineProperty(navigator, "clipboard", original);
  }
});

/** Stands in for the browser's own copy command, which fires a `copy` event and reports whether it worked. */
function stubCopyCommand(works: boolean): Array<string> {
  const copied: Array<string> = [];
  Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true });
  Object.defineProperty(document, "execCommand", {
    configurable: true,
    value: () => {
      const clipboardData = { setData: (_type: string, text: string) => copied.push(text) };
      document.dispatchEvent(Object.assign(new Event("copy", { cancelable: true }), { clipboardData }));
      return works;
    },
  });
  return copied;
}

test("copies on a page without the clipboard API, and leaves nothing behind", async () => {
  const copied = stubCopyCommand(true);
  const before = document.body.innerHTML;

  await copyText("first-password");

  expect(copied).toEqual(["first-password"]);
  expect(document.body.innerHTML).toBe(before);
});

test("fails when the browser refuses to copy, so that the button does not say it did", async () => {
  stubCopyCommand(false);
  await expect(copyText("first-password")).rejects.toThrow();
});
