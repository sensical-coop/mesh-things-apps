import { cx } from "@mtt/ui/utils";
import { useEffect, useRef } from "react";
import type { ReactElement } from "react";
import type { Surface } from "./pixels";

const FRAME_MS = 66;
/** Motion that starts by itself and lasts longer needs a way to pause it (WCAG 2.2.2). */
const ANIMATION_MS = 5000;

export type PixelCanvasProps = {
  /** Paints one frame. Declare it outside the component: a new function restarts the canvas. */
  draw: (surface: Surface, seconds: number) => void;
  animated?: boolean;
  /** Describes the drawing. Left out, the canvas is decoration. */
  label?: string;
  className?: string;
};

/**
 * A canvas in the brand's coral that follows its box. An animated one moves for a few seconds and stays on its
 * last frame; it holds still under reduced motion.
 */
export function PixelCanvas({ draw, animated = false, label, className }: PixelCanvasProps): ReactElement {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) {
      return;
    }
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let startedAt = 0;
    let paintedAt = 0;

    const paint = () => {
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      const { clientWidth: width, clientHeight: height } = canvas;
      // Assigning either size clears and reallocates the canvas.
      if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
      }
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.clearRect(0, 0, width, height);
      context.fillStyle = getComputedStyle(canvas).color;
      draw({ context, width, height }, paintedAt / 1000);
    };
    const tick = (now: number) => {
      if (now - startedAt >= ANIMATION_MS) {
        return;
      }
      frame = requestAnimationFrame(tick);
      if (now - paintedAt >= FRAME_MS && canvas.getBoundingClientRect().bottom > 0) {
        paintedAt = now;
        paint();
      }
    };
    const start = () => {
      cancelAnimationFrame(frame);
      if (animated && !still.matches) {
        startedAt = performance.now();
        frame = requestAnimationFrame(tick);
      }
    };

    start();
    // Its first call paints the first frame.
    const observer = new ResizeObserver(paint);
    observer.observe(canvas);
    still.addEventListener("change", start);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      still.removeEventListener("change", start);
    };
  }, [draw, animated]);

  return (
    <canvas
      ref={ref}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cx("block text-accent-500", className)}
    />
  );
}
