// The dialog motion of the surface-morph skill (github.com/batuhankarasakal/Skills), for dialogs Base UI mounts,
// focuses and unmounts: it waits for the animations of the popup before it takes it away.
const RETURN = "cubic-bezier(.4,0,.2,1)";
/** Later than this after a click, the dialog answers something else (a session that ran out) and has no origin. */
const RECENT_MS = 1000;
/** Past the shadow, so the clip hides nothing when it goes. */
const SHADOW = 40;

type Track = {
  name: string;
  node: Element;
  closed: Keyframe;
  opened: Keyframe;
  /** Delay and length, as fractions of the move. */
  enter?: [number, number];
  exit?: [number, number];
  /** Where a clip meets its box, just before it opens past it. */
  landing?: Keyframe;
};

export type DialogMotion = {
  open: boolean;
  trigger?: Element;
  running: Map<string, { node: Element; animation: Animation }>;
  release: () => void;
};

let clicked: { trigger: Element; at: number } | undefined;

// Safari doesn't focus a clicked button, so the focused element can't tell which one opened the dialog.
globalThis.document?.addEventListener(
  "click",
  ({ target }) => {
    let trigger = (target as Element | null)?.closest("a, button, [role^=menuitem]");
    // A menu closes as its item opens the dialog; the button of the menu stays.
    for (let menu = trigger?.closest("[role=menu]"); menu; menu = trigger?.closest("[role=menu]")) {
      trigger = document.getElementById(menu.getAttribute("aria-labelledby") ?? "");
    }
    clicked = trigger ? { trigger, at: performance.now() } : undefined;
  },
  true,
);

function onScreen(element: Element): boolean {
  const { width, top, right, bottom, left } = element.getBoundingClientRect();
  return width > 0 && bottom > 0 && right > 0 && top < window.innerHeight && left < window.innerWidth;
}

function radius(element: Element, { width, height }: DOMRect): number {
  return Math.min(Number.parseFloat(getComputedStyle(element).borderTopLeftRadius) || 0, width / 2, height / 2);
}

/**
 * Safari sticks a row by the dialog's box on screen, so a scaled dialog carries its buttons off into the form: until
 * the move ends, the title and the buttons stay where they rest. Returns what lets them stick again.
 */
function holdSticky(popup: HTMLElement): () => void {
  const rows = [...popup.querySelectorAll<HTMLElement>(".sticky.top-0, .sticky.bottom-0")];
  const rest = rows.map((row) => row.getBoundingClientRect().top);
  for (const { style } of rows) {
    style.position = "relative";
    style.inset = "auto";
  }
  const shifts = rows.map((row, i) => rest[i]! - row.getBoundingClientRect().top);
  rows.forEach(({ style }, i) => {
    style.top = `${shifts[i]!}px`;
  });
  return () => {
    for (const { style } of rows) {
      style.position = "";
      style.inset = "";
    }
  };
}

/** The popup as the box of its trigger: one uniform scale and a clip, so the text never stretches. */
function growth(trigger: Element, popup: Element, card: boolean): { duration: number; track: Omit<Track, "node"> } {
  const from = trigger.getBoundingClientRect();
  const to = popup.getBoundingClientRect();
  const scale = card ? from.width / to.width : Math.max(from.width / to.width, from.height / to.height);
  const width = from.width / scale;
  const height = from.height / scale;
  // A card lines up with the top of its detail, a button with the middle.
  const x = card ? 0 : (to.width - width) / 2;
  const y = card ? 0 : (to.height - height) / 2;
  const corner = radius(popup, to);
  const travel = Math.hypot(
    from.x + from.width / 2 - to.x - to.width / 2,
    from.y + from.height / 2 - to.y - to.height / 2,
  );
  const growing = (Math.abs(from.width - to.width) + Math.abs(from.height - to.height)) / 2;
  return {
    duration: Math.min(520, Math.max(240, 160 + 7 * Math.sqrt(travel + growing))),
    track: {
      name: "surface",
      closed: {
        translate: `${from.x - to.x - scale * x}px ${from.y - to.y - scale * y}px`,
        scale: `${scale}`,
        transformOrigin: "0 0",
        clipPath: `inset(${y}px ${to.width - x - width}px ${Math.max(0, to.height - y - height)}px ${x}px round ${radius(trigger, from) / scale}px)`,
      },
      opened: {
        translate: "0px 0px",
        scale: "1",
        transformOrigin: "0 0",
        clipPath: `inset(${-SHADOW}px round ${corner}px)`,
      },
      landing: { clipPath: `inset(0px round ${corner}px)` },
    },
  };
}

/**
 * Grows a dialog out of the button that opened it, or closes it back into where that button is now. A button marked
 * `data-morph-card` covers a card, which fades out under its detail. Without a button on screen the dialog scales in
 * place, and with reduced motion it only fades. `last` is what this returned before: a move cut short continues from
 * where it is.
 */
export function moveDialog(
  popup: HTMLElement,
  backdrop: HTMLElement | null,
  open: boolean,
  last?: DialogMotion,
): DialogMotion {
  if (last?.open === open) {
    return last;
  }
  const recent = clicked && performance.now() - clicked.at < RECENT_MS ? clicked.trigger : undefined;
  const trigger = (open && recent) || last?.trigger;

  const now = new Map<string, Keyframe>();
  let covered = 1;
  for (const [name, { node, animation }] of last?.running ?? []) {
    if (animation.playState === "running") {
      const { translate, scale, clipPath, opacity, filter } = getComputedStyle(node);
      now.set(name, { translate, scale, clipPath, opacity, filter });
      if (name === "surface") {
        covered = Math.max(0.2, animation.effect?.getComputedTiming().progress ?? 1);
      }
    }
  }
  // Before measuring: a move still running would skew the popup's box.
  for (const { animation } of last?.running.values() ?? []) {
    animation.cancel();
  }
  last?.release();
  const release = holdSticky(popup);

  const fade = { closed: { opacity: 0 }, opened: { opacity: 1 } };
  const tracks: Array<Track> = backdrop ? [{ name: "backdrop", node: backdrop, ...fade }] : [];
  let duration = 240;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    duration = open ? 150 : 100;
    tracks.push({ name: "surface", node: popup, ...fade });
  } else {
    if (trigger && onScreen(trigger)) {
      const card = trigger.matches("[data-morph-card]") ? trigger.parentElement : null;
      const grown = growth(trigger, popup, Boolean(card));
      duration = grown.duration;
      tracks.push(
        { node: popup, ...grown.track },
        { name: "fade", node: popup, ...fade, enter: [0, 0.25], exit: [0.6, 0.4] },
      );
      if (card) {
        tracks.push({
          name: "card",
          node: card,
          closed: { opacity: 1, filter: "blur(0px)" },
          opened: { opacity: 0, filter: "blur(4px)" },
          enter: [0, 0.3],
          exit: [0.55, 0.45],
        });
      }
    } else {
      tracks.push(
        { name: "surface", node: popup, closed: { scale: "0.96" }, opened: { scale: "1" } },
        { name: "fade", node: popup, ...fade },
      );
    }
    duration *= (open ? 1 : 0.7) * covered;
  }

  const easing = open ? getComputedStyle(popup).getPropertyValue("--oa-spring") : RETURN;
  const running: DialogMotion["running"] = new Map();
  for (const { name, node, closed, opened, enter, exit, landing } of tracks) {
    const [from, to] = open ? [closed, opened] : [opened, closed];
    const [delay, length] = (open ? enter : exit) ?? ([0, 1] as const);
    const current = now.get(name);
    const start = current ? Object.fromEntries(Object.keys(from).map((key) => [key, current[key] ?? from[key]])) : from;
    const middle = landing && !current ? [{ ...landing, offset: open ? 0.995 : 0.005 }] : [];
    running.set(name, {
      node,
      animation: node.animate([start, ...middle, to], {
        duration: duration * length,
        delay: duration * delay,
        easing,
        // What ends hidden stays hidden: the closed dialog until it unmounts, the card until its detail closes.
        fill: open === (name === "card") ? "both" : "backwards",
      }),
    });
  }
  if (open) {
    running.get("surface")!.animation.onfinish = release;
  }
  return { open, trigger, running, release };
}
