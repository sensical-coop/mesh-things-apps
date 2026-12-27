import { memo, useMemo, useState } from "react";
import type { ReactElement, ReactNode } from "react";
import { DialogPresenceContext } from "@/hooks/use-dialog-presence";

/** Keeps the dialog as it was last shown: once closed, whatever it was about is gone from the page. */
const Shown = memo(
  function Shown({ children }: { open: boolean; children: ReactNode }) {
    return children;
  },
  (_, next) => !next.open,
);

/**
 * Mounts the dialog given as its child, `{x ? <XDialog x={x} /> : null}`, and unmounts it once it has faded out.
 * Every opening is a fresh mount, so a dialog never resets its own state or copes with having nothing to show.
 */
export function DialogPresence({ children }: { children: ReactNode }): ReactElement | null {
  const open = Boolean(children);
  const [state, setState] = useState({ open, openings: 0, mounted: open });
  if (open !== state.open) {
    setState({ open, openings: state.openings + (open ? 1 : 0), mounted: true });
  }
  const presence = useMemo(
    () => ({ open, onExited: () => setState((last) => (last.open ? last : { ...last, mounted: false })) }),
    [open],
  );
  return state.mounted ? (
    <DialogPresenceContext value={presence}>
      <Shown key={state.openings} open={open}>
        {children}
      </Shown>
    </DialogPresenceContext>
  ) : null;
}
