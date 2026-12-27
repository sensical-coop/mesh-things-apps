// beui.dev/sounds: the engine (lib/sounds/engine.ts), its audio context (lib/audio-context.ts) and six recipes.
// House edits: one file; no SoundProvider, page-wide settings, pitch, offline rendering or unused materials;
// a recipe plays at the volume the caller passes; any context that isn't running is resumed, not only a suspended one.
//
// Every sound is a short recipe played with Web Audio the moment it is asked for. Nothing is downloaded.
// Recipes are built the way a real tap sounds: a contact click (a millisecond of filtered noise), a body that
// rings at a few inharmonic partials of a material and settles in pitch, and a little of a small room behind it.

interface ToneSpec {
  /** Start frequency in Hz. */
  freq: number;
  /** End frequency in Hz; glides from `freq` over the attack plus decay. */
  to?: number;
  /** Starts this many times higher and settles to `freq` in about 15 ms, like a struck object. */
  bend?: number;
  /** Delay from the sound's start, in seconds. */
  at?: number;
  attack?: number;
  /** Time to fade to silence after the attack, in seconds. */
  decay: number;
  gain: number;
}

interface NoiseSpec {
  filter?: BiquadFilterType;
  /** Filter frequency in Hz. */
  freq: number;
  /** End filter frequency in Hz; sweeps from `freq` over the decay. */
  to?: number;
  q?: number;
  at?: number;
  attack?: number;
  decay: number;
  gain: number;
}

interface ClickSpec {
  /** Band center in Hz: 1-2 kHz is a soft knock, 3-5 kHz a crisp click. */
  freq: number;
  q?: number;
  at?: number;
  decay?: number;
  gain: number;
}

/** How a material rings: partials as [frequency ratio, level]; higher ones decay in `decay / ratio ** damping`. */
interface Material {
  partials: readonly (readonly [ratio: number, level: number])[];
  damping: number;
}

// Partial ratios follow the modes of small struck objects: a free bar for wood, a cup for glass, a tuned bar for the mallet.
const MATERIALS = {
  wood: { partials: [[1, 1], [2.76, 0.3], [5.4, 0.08]], damping: 1.3 },
  glass: { partials: [[1, 1], [2.32, 0.42], [4.25, 0.2], [6.63, 0.08]], damping: 0.55 },
  mallet: { partials: [[1, 1], [3.99, 0.2], [9.14, 0.05]], damping: 0.8 },
  bell: { partials: [[1, 1], [2.0, 0.34], [2.76, 0.2], [5.4, 0.07]], damping: 0.5 },
} satisfies Record<string, Material>;

interface StrikeSpec {
  /** Fundamental in Hz. */
  freq: number;
  material: keyof typeof MATERIALS;
  bend?: number;
  at?: number;
  decay: number;
  gain: number;
}

interface Voice {
  tone(spec: ToneSpec): void;
  noise(spec: NoiseSpec): void;
  click(spec: ClickSpec): void;
  strike(spec: StrikeSpec): void;
}

// Keeps a sum of voices well under clipping at volume 1.
const MASTER_GAIN = 0.16;
const SILENT = 0.0001;
// Time a strike or bend takes to settle onto its pitch.
const SETTLE = 0.015;

let shared: AudioContext | null = null;

/** The page's one context, created on first call and resumed if the browser holds it. Null without Web Audio. */
export function getAudioContext(): AudioContext | null {
  if (!shared) {
    if (typeof AudioContext === "undefined") return null;
    shared = new AudioContext();
  }
  // Browsers refuse outside a user gesture; a later gesture asks again.
  if (shared.state !== "running") void shared.resume().catch(() => undefined);
  return shared;
}

let noiseBuffer: AudioBuffer | null = null;

/** One second of white noise, shared by every noise voice. */
function whiteNoise(context: AudioContext) {
  if (!noiseBuffer) {
    noiseBuffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  return noiseBuffer;
}

// A small, soft room: 8 early reflections, then a diffuse tail that falls 60 dB in 0.3 s and darkens as it
// fades, the way air and soft walls absorb highs first.
const ROOM_LENGTH = 0.3;
// The convolver's equal-power normalization leaves the room about 15 dB under the dry sound; this brings
// `room: 0.12` to a tail heard only as space.
const ROOM_GAIN = 6;
let sharedRoom: ConvolverNode | null = null;

/** One convolver, shared by every play: building it is the expensive part, sending to it is cheap. */
function roomOf(context: AudioContext) {
  if (!sharedRoom) {
    const rate = context.sampleRate;
    const length = Math.ceil(ROOM_LENGTH * rate);
    const buffer = context.createBuffer(2, length, rate);
    for (let channel = 0; channel < 2; channel++) {
      const data = buffer.getChannelData(channel);
      let smooth = 0;
      for (let i = Math.floor(0.004 * rate); i < length; i++) {
        const t = i / rate;
        // One-pole low-pass whose cutoff closes over the tail.
        const brightness = 0.7 * Math.exp(-t / 0.08) + 0.08;
        smooth += brightness * (Math.random() * 2 - 1 - smooth);
        data[i] = smooth * Math.exp(-t / 0.043);
      }
      for (let r = 0; r < 8; r++) {
        const at = Math.floor((0.005 + Math.random() * 0.022) * rate);
        data[at] = (data[at] ?? 0) + (Math.random() < 0.5 ? -1 : 1) * (0.5 - r * 0.05);
      }
    }
    sharedRoom = context.createConvolver();
    sharedRoom.buffer = buffer;
    sharedRoom.connect(context.destination);
  }
  return sharedRoom;
}

/** A linear attack to `peak`, then an exponential fall to silence. */
function envelope(param: AudioParam, start: number, attack: number, decay: number, peak: number) {
  param.setValueAtTime(0, start);
  param.linearRampToValueAtTime(Math.max(peak, SILENT), start + attack);
  param.exponentialRampToValueAtTime(SILENT, start + attack + decay);
}

function voiceFor(context: AudioContext, when: number, output: AudioNode): Voice {
  // Partials above this only add hiss on small speakers, or alias near Nyquist.
  const ceiling = Math.min(12000, context.sampleRate * 0.45);

  const tone: Voice["tone"] = ({ freq, to, bend, at = 0, attack = 0.002, decay, gain }) => {
    const start = when + at;
    const osc = context.createOscillator();
    const amp = context.createGain();
    osc.frequency.setValueAtTime(freq * (bend ?? 1), start);
    if (bend !== undefined) osc.frequency.exponentialRampToValueAtTime(freq, start + SETTLE);
    if (to !== undefined) osc.frequency.exponentialRampToValueAtTime(to, start + Math.max(attack + decay, SETTLE));
    envelope(amp.gain, start, attack, decay, gain);
    osc.connect(amp).connect(output);
    osc.start(start);
    osc.stop(start + attack + decay + 0.02);
  };

  const noise: Voice["noise"] = ({ filter = "bandpass", freq, to, q = 1, at = 0, attack = 0.002, decay, gain }) => {
    const start = when + at;
    const source = context.createBufferSource();
    const shape = context.createBiquadFilter();
    const amp = context.createGain();
    source.buffer = whiteNoise(context);
    shape.type = filter;
    shape.Q.value = q;
    shape.frequency.setValueAtTime(freq, start);
    if (to !== undefined) shape.frequency.exponentialRampToValueAtTime(to, start + attack + decay);
    envelope(amp.gain, start, attack, decay, gain);
    source.connect(shape).connect(amp).connect(output);
    // A random offset into the buffer keeps each burst a little different.
    source.start(start, Math.random() * 0.5);
    source.stop(start + attack + decay + 0.02);
  };

  return {
    tone,
    noise,
    click({ freq, q = 2, at = 0, decay = 0.005, gain }) {
      // A little spread on the band, so no two contacts are identical.
      noise({ freq: freq * (0.94 + Math.random() * 0.12), q, at, attack: 0.0005, decay, gain });
    },
    strike({ freq, material, bend = 1.01, at = 0, decay, gain }) {
      const { partials, damping }: Material = MATERIALS[material];
      for (const [ratio, level] of partials) {
        if (freq * ratio * bend > ceiling) continue;
        tone({
          // Real objects are never perfectly tuned; a hair of detune per partial.
          freq: freq * ratio * (1 + (Math.random() * 2 - 1) * 0.003),
          bend,
          at,
          attack: 0.001,
          decay: decay / ratio ** damping,
          gain: gain * level,
        });
      }
    },
  };
}

/** Turns a recipe into a function that plays it now, at a volume from 0 to 1. `room` is how much of the room it is in. */
function defineSound({ room, build }: { room: number; build: (voice: Voice) => void }) {
  return (context: AudioContext, volume: number) => {
    const output = context.createGain();
    output.gain.value = MASTER_GAIN * volume;
    output.connect(context.destination);
    const send = context.createGain();
    send.gain.value = room * ROOM_GAIN;
    output.connect(send).connect(roomOf(context));
    build(voiceFor(context, context.currentTime + 0.005, output));
  };
}

export const SOUNDS = {
  /** A resonant brass bell chime with rich natural partials, for alarms, timers and reminders. */
  bell: defineSound({
    room: 0.32,
    build: (v) => {
      v.click({ freq: 3800, q: 1.4, decay: 0.003, gain: 0.18 });
      v.strike({ freq: 659.25, material: "bell", bend: 1.003, decay: 0.45, gain: 0.5 });
      v.tone({ freq: 1318.5, decay: 0.3, gain: 0.25 });
      v.tone({ freq: 1977.75, decay: 0.18, gain: 0.12 });
    },
  }),
  /** Two soft mallet notes on a wooden bar, rising a fifth, for a saved or completed action. */
  success: defineSound({
    room: 0.25,
    build: (v) => {
      v.click({ freq: 2500, q: 1, decay: 0.004, gain: 0.18 });
      v.strike({ freq: 1047, material: "mallet", decay: 0.28, gain: 0.5 });
      v.click({ freq: 2500, q: 1, at: 0.085, decay: 0.004, gain: 0.18 });
      v.strike({ freq: 1568, material: "mallet", at: 0.085, decay: 0.38, gain: 0.5 });
    },
  }),
  /** Two dull wooden knocks falling, with a soft beat in each, for a failed action. */
  error: defineSound({
    room: 0.15,
    build: (v) => {
      for (const [at, freq, decay] of [
        [0, 330, 0.12],
        [0.1, 262, 0.2],
      ] as const) {
        v.click({ freq: 1200, q: 1, at, decay: 0.006, gain: 0.28 });
        v.strike({ freq, material: "wood", bend: 1.08, at, decay, gain: 0.5 });
        // A second body a hair flat beats against the first: the old buzz, softened.
        v.tone({ freq: freq * 1.012, at, decay: decay * 0.8, gain: 0.18 });
        v.tone({ freq: freq / 2, bend: 1.2, at, decay: decay * 0.5, gain: 0.22 });
      }
    },
  }),
  /** Two quick rising glass ticks, like a small duplicate, for copying to the clipboard. */
  copy: defineSound({
    room: 0.1,
    build: (v) => {
      v.click({ freq: 4200, q: 2, decay: 0.003, gain: 0.3 });
      v.strike({ freq: 1900, material: "glass", decay: 0.03, gain: 0.4 });
      v.click({ freq: 5000, q: 2, at: 0.055, decay: 0.003, gain: 0.3 });
      v.strike({ freq: 2500, material: "glass", at: 0.055, decay: 0.035, gain: 0.4 });
    },
  }),
  /** Two even taps on a small glass block, for a heads-up that needs a look. */
  warning: defineSound({
    room: 0.18,
    build: (v) => {
      for (const at of [0, 0.12]) {
        v.click({ freq: 2200, q: 1.4, at, decay: 0.004, gain: 0.22 });
        v.strike({ freq: 740, material: "glass", at, decay: 0.1, gain: 0.45 });
      }
    },
  }),
  /** A short paper crumple that drops away, for removing or trashing an item. */
  delete: defineSound({
    room: 0.15,
    build: (v) => {
      // Crackles at random moments, each a little lower and quieter, so every crumple is different.
      for (let i = 0; i < 7; i++) {
        const at = i * 0.016 + Math.random() * 0.012;
        v.click({ freq: 3000 - i * 300, q: 1.2, at, decay: 0.006 + Math.random() * 0.006, gain: 0.7 - i * 0.07 });
      }
      v.noise({ filter: "lowpass", freq: 2200, to: 300, q: 0.7, attack: 0.005, decay: 0.14, gain: 0.5 });
      v.tone({ freq: 240, to: 110, attack: 0.004, decay: 0.12, gain: 0.35 });
    },
  }),
};
