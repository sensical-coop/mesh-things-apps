import { createContext, useContext } from "react";

type Presence = {
  open: boolean;
  onExited: () => void;
};

/** Without a `DialogPresence` around it, a dialog is open for as long as it is mounted. */
export const DialogPresenceContext = createContext<Presence>({ open: true, onExited: () => {} });

export function useDialogPresence(): Presence {
  return useContext(DialogPresenceContext);
}
