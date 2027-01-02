/** Writes text to the clipboard, also on a page served over plain HTTP, where browsers leave out `navigator.clipboard`. */
export async function copyText(text: string): Promise<void> {
  if (navigator.clipboard) {
    return navigator.clipboard.writeText(text);
  }
  const onCopy = (event: ClipboardEvent): void => {
    event.preventDefault();
    event.stopImmediatePropagation();
    event.clipboardData?.setData("text/plain", text);
  };
  // Safari only copies while something is selected. A range, unlike a text field, leaves the focus in an open dialog.
  const selection = getSelection();
  const previous = selection?.rangeCount ? selection.getRangeAt(0) : null;
  const holder = document.createElement("span");
  holder.textContent = text;
  holder.ariaHidden = "true";
  holder.style.cssText =
    "position: fixed; inset: 0 auto auto 0; clip-path: inset(50%); white-space: pre; user-select: text";
  document.body.append(holder);
  selection?.selectAllChildren(holder);
  document.addEventListener("copy", onCopy, { capture: true });
  try {
    if (!document.execCommand("copy")) {
      throw new Error("The browser refused to copy");
    }
  } finally {
    document.removeEventListener("copy", onCopy, { capture: true });
    holder.remove();
    selection?.removeAllRanges();
    if (previous) {
      selection?.addRange(previous);
    }
  }
}
