import { getSoundLevel, SOUND_EVENT } from "@mtt/ui/sound";
import type { SoundLevel } from "@mtt/ui/sound";
import { useSyncExternalStore } from "react";

/** `storage` fires in the other tabs, so silencing one silences all. */
function subscribeSound(onStoreChange: () => void): () => void {
  globalThis.addEventListener(SOUND_EVENT, onStoreChange);
  globalThis.addEventListener("storage", onStoreChange);
  return () => {
    globalThis.removeEventListener(SOUND_EVENT, onStoreChange);
    globalThis.removeEventListener("storage", onStoreChange);
  };
}

export function useSoundLevel(): SoundLevel {
  return useSyncExternalStore(subscribeSound, getSoundLevel, getSoundLevel);
}
