import { getAudioContext, SOUNDS } from "./vendor/beui/sounds.ts";

const SOUND_STORAGE_KEY = "boardui:sound";
export const SOUND_EVENT = "boardui:sound-change";

/** How loud the interface is, in the order the control steps through them. Silent until someone asks for sound. */
const VOLUMES = { off: 0, low: 0.4, high: 1 };
export type SoundLevel = keyof typeof VOLUMES;
const LEVELS = ["off", "low", "high"] as const satisfies ReadonlyArray<SoundLevel>;

/** Seconds in which the same sound plays once, so several meshes alarming together ring one bell. */
const REPEAT_GAP = 1;
const lastPlayed = new Map<keyof typeof SOUNDS, number>();

export function getSoundLevel(): SoundLevel {
  try {
    const stored = localStorage.getItem(SOUND_STORAGE_KEY);
    return LEVELS.find((level) => level === stored) ?? "off";
  } catch {
    /* private mode */
    return "off";
  }
}

/** Steps to the next level and plays the bell at it, the loudest thing it will be. */
export function cycleSoundLevel(): void {
  const next = LEVELS[(LEVELS.indexOf(getSoundLevel()) + 1) % LEVELS.length] ?? "off";
  try {
    localStorage.setItem(SOUND_STORAGE_KEY, next);
  } catch {
    /* private mode */
  }
  globalThis.dispatchEvent(new Event(SOUND_EVENT));
  lastPlayed.clear();
  playSound("bell");
}

/** Plays a sound at the chosen level. The screen must show the same change: many people will never hear it. */
export function playSound(name: keyof typeof SOUNDS): void {
  const volume = VOLUMES[getSoundLevel()];
  const context = volume > 0 ? getAudioContext() : null;
  // A sound scheduled while the browser holds the context would play late, with all the others held.
  // During a gesture the resume just asked for is granted.
  if (!context || (context.state !== "running" && !navigator.userActivation.isActive)) {
    return;
  }
  const now = context.currentTime;
  if (now - (lastPlayed.get(name) ?? -REPEAT_GAP) < REPEAT_GAP) {
    return;
  }
  lastPlayed.set(name, now);
  SOUNDS[name](context, volume);
}

/** After a reload the browser allows sound only from a gesture on, so each one asks for it. */
export function initSound(): void {
  const unlock = () => {
    if (getSoundLevel() !== "off") {
      getAudioContext();
    }
  };
  globalThis.addEventListener("click", unlock, { capture: true });
  globalThis.addEventListener("keydown", unlock, { capture: true });
}
