import { moveDialog } from "@mtt/ui/utils/dialog-motion";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type Call = { node: Element; frames: Array<Keyframe>; timing: KeyframeAnimationOptions };

let calls: Array<Call> = [];

function box(node: Element, x: number, y: number, width: number, height: number): void {
  node.getBoundingClientRect = () =>
    ({ x, y, width, height, left: x, top: y, right: x + width, bottom: y + height }) as DOMRect;
}

function element(html: string): HTMLElement {
  const holder = document.createElement("div");
  holder.innerHTML = html;
  document.body.append(holder);
  return holder.firstElementChild as HTMLElement;
}

function dialog(): HTMLElement {
  const popup = element("<div role='dialog'></div>");
  box(popup, 300, 200, 400, 300);
  return popup;
}

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, "animate").mockImplementation(function (this: Element, frames, timing) {
    calls.push({ node: this, frames: frames as Array<Keyframe>, timing: timing as KeyframeAnimationOptions });
    return { playState: "finished", cancel() {} } as Animation;
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  calls = [];
  document.body.replaceChildren();
  document.body.click();
});

describe("moveDialog", () => {
  it("grows out of the clicked button and closes back into where it is by then", () => {
    const button = element("<button><span>Edit</span></button>");
    box(button, 100, 100, 80, 30);
    const popup = dialog();
    button.querySelector("span")!.click();

    const opened = moveDialog(popup, null, true);
    // One scale for both axes: the clip, not a stretch, makes up for the different shape.
    expect(calls[0]!.frames[0]).toMatchObject({ translate: "-200px -115px", scale: "0.2" });
    expect(calls[0]!.frames[0]!.clipPath).toBe("inset(75px 0px 75px 0px round 0px)");

    calls = [];
    box(button, 100, 160, 80, 30);
    moveDialog(popup, null, false, opened);
    expect(calls[0]!.frames.at(-1)).toMatchObject({ translate: "-200px -55px", scale: "0.2" });
  });

  it("closes in place when the button is gone", () => {
    const button = element("<button></button>");
    box(button, 100, 100, 80, 30);
    const popup = dialog();
    button.click();
    const opened = moveDialog(popup, null, true);
    calls = [];
    box(button, 0, 0, 0, 0);
    moveDialog(popup, null, false, opened);
    expect(calls[0]!.frames.at(-1)).toEqual({ scale: "0.96" });
  });

  it("grows a dialog opened from a submenu out of the button of the menu", () => {
    const button = element("<button id='more'></button>");
    box(button, 100, 100, 80, 30);
    element("<div role='menu' aria-labelledby='more'><div role='menuitem' id='sub'></div></div>");
    element("<div role='menu' aria-labelledby='sub'><div role='menuitem' id='item'></div></div>");
    document.getElementById("item")!.click();
    expect(moveDialog(dialog(), null, true).trigger).toBe(button);
  });

  it("holds a card faded out while its detail is open, and lets go when it closes", () => {
    const button = element("<div><button data-morph-card></button></div>").firstElementChild as HTMLElement;
    box(button, 100, 100, 200, 100);
    const popup = dialog();
    button.click();
    const opened = moveDialog(popup, null, true);
    const card = () => calls.find(({ node }) => node === button.parentElement)!;
    expect(card().frames.at(-1)).toMatchObject({ opacity: 0 });
    expect(card().timing.fill).toBe("both");

    calls = [];
    moveDialog(popup, null, false, opened);
    expect(card().frames.at(-1)).toMatchObject({ opacity: 1 });
    expect(card().timing.fill).toBe("backwards");
  });

  it("only fades with reduced motion", () => {
    vi.spyOn(window, "matchMedia").mockReturnValueOnce({ matches: true } as MediaQueryList);
    const button = element("<button></button>");
    box(button, 100, 100, 80, 30);
    button.click();
    moveDialog(dialog(), null, true);
    expect(calls.map(({ frames }) => frames)).toEqual([[{ opacity: 0 }, { opacity: 1 }]]);
  });
});
