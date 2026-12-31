import { useElementScrollRestoration, useRouter } from "@tanstack/react-router";
import { useEffect } from "react";

/** Long enough that a smooth scroll past several sections only counts where it stops. */
const SETTLED_MS = 150;

/** Keeps the address on the section being read, so that a reload or a shared link opens there. */
export function useSectionHash(): void {
  const router = useRouter();
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const update = () => {
      const line = window.innerHeight / 3;
      const sections = [...document.querySelectorAll("main > section[id]")];
      // The last section is too short to reach the line: the page ends first.
      const atEnd = window.scrollY > 0 && window.scrollY + window.innerHeight >= document.body.scrollHeight - 2;
      const passed = atEnd ? sections : sections.filter((section) => section.getBoundingClientRect().top <= line);
      const hash = passed.at(-1)?.id ?? "";
      if (hash !== router.state.location.hash) {
        // The page is already there: the router must not scroll to the section's start, now or on a reload.
        const still = { replace: true, resetScroll: false, hashScrollIntoView: false };
        void router.navigate({ to: ".", search: true, hash, ...still });
      }
    };
    const onScroll = () => {
      clearTimeout(timer);
      timer = setTimeout(update, SETTLED_MS);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
    };
  }, [router]);

  // Back or a reload: the router returns to where the reader was, not to the section's start.
  const restored = useElementScrollRestoration({ getElement: () => window }) !== undefined;
  useEffect(() => {
    const { hash, state } = router.state.location;
    if (!hash || restored || state.__hashScrollIntoViewOptions === false) {
      return;
    }
    // Opened at a section: the text takes another height once its font arrives, and the first scroll misses.
    const moved = new AbortController();
    void document.fonts?.ready.then(() => {
      if (!moved.signal.aborted && router.state.location.hash === hash) {
        document.getElementById(hash)?.scrollIntoView();
      }
    });
    const stop = () => moved.abort();
    for (const input of ["wheel", "touchmove", "keydown", "pointerdown"]) {
      window.addEventListener(input, stop, { passive: true, signal: moved.signal });
    }
    return stop;
  }, [router, restored]);
}
