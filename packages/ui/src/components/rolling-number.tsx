import { motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";

const ROLL = { duration: 0.32, ease: [0.65, 0, 0.25, 1] } as const;
const STAGGER = 0.018; // each digit starts a little after the one on its right
const ROLL_ENDS = 500; // past the last digit's stagger, in milliseconds
const RESTING = { y: "0em", opacity: 1 };

// One number, its sign included, with no other digit around it.
const SINGLE_NUMBER = /^(\D*?)([-−]?\d(?:[\d.,\s]*\d)?)(\D*)$/;
// A separator before three digits groups thousands; before any other count it starts the decimals.
const DECIMALS = /[.,](?:\d{1,2}|\d{4,})$/;

type Parsed = { before: string; after: string; value: number; glyphs: Map<number, string> };

function parse(text: string): Parsed | null {
  const match = SINGLE_NUMBER.exec(text);
  if (!match) {
    return null;
  }
  const [, before = "", digits = "", after = ""] = match;
  const decimals = digits.search(DECIMALS);
  const point = decimals < 0 ? digits.length : decimals;
  const size = Number(`${digits.slice(0, point).replaceAll(/\D/g, "")}.${digits.slice(point + 1)}`);
  return {
    before,
    after,
    value: /^[-−]/.test(digits) ? -size : size,
    // By place around the decimal point, so 99 and 100 share their units and tens.
    glyphs: new Map(Array.from(digits, (glyph, index) => [point - index, glyph])),
  };
}

/** A number whose changed digits roll to the new figure, up when it grows and down when it shrinks. */
export function RollingNumber({ text }: { text: string }) {
  const still = useReducedMotion();
  const [{ shown, from }, setRoll] = useState<{ shown: string; from: Parsed | null }>({ shown: text, from: null });

  if (shown !== text) {
    setRoll({ shown: text, from: parse(shown) });
  }

  // At rest it is plain text again: selectable, and wrapping like any other.
  useEffect(() => {
    if (!from) {
      return;
    }
    const timer = setTimeout(() => setRoll((roll) => ({ ...roll, from: null })), ROLL_ENDS);
    return () => clearTimeout(timer);
  }, [from]);

  const to = from && parse(text);
  if (still || !from || !to || from.before !== to.before || from.after !== to.after) {
    return text;
  }

  const places = [...new Set([...from.glyphs.keys(), ...to.glyphs.keys()])].sort((a, b) => b - a);
  const changed = places.filter((place) => from.glyphs.get(place) !== to.glyphs.get(place));
  const up = to.value >= from.value ? 1 : -1;
  const below = { y: `${up * 0.5}em`, opacity: 0 };
  const above = { y: `${up * -0.5}em`, opacity: 0 };

  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden className="inline-flex whitespace-pre">
        {/* An empty first item would sink the baseline and make the line taller. */}
        {to.before ? <span>{to.before}</span> : null}
        {places.map((place) => {
          const was = from.glyphs.get(place);
          const now = to.glyphs.get(place);
          const delay = Math.max(changed.length - 1 - changed.indexOf(place), 0) * STAGGER;
          const transition = { ...ROLL, delay };
          return (
            <motion.span
              key={place}
              className="relative inline-block"
              initial={{ width: was ? "auto" : 0 }}
              animate={{ width: now ? "auto" : 0 }}
              transition={transition}
            >
              {/* Keyed by glyph, so a figure that changes again mid-roll carries on from where each one is. */}
              {now ? (
                <motion.span
                  key={now}
                  className="inline-block"
                  initial={now === was ? RESTING : below}
                  animate={RESTING}
                  transition={transition}
                >
                  {now}
                </motion.span>
              ) : (
                "\u200B"
              )}
              {was && was !== now ? (
                <motion.span
                  key={was}
                  className="absolute inset-s-0 top-0 inline-block"
                  initial={RESTING}
                  animate={above}
                  transition={transition}
                >
                  {was}
                </motion.span>
              ) : null}
            </motion.span>
          );
        })}
        <span>{to.after}</span>
      </span>
    </>
  );
}
