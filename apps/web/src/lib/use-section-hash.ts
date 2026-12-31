import { useRouter } from "@tanstack/react-router";
import { useEffect } from "react";

/** Long enough that a smooth scroll past several sections only counts where it stops. */
const SETTLED_MS = 150;

/** The visit already scrolled to its section: another language draws the page again, and must leave it where it is. */
let placedVisit: string | undefined;

/** Keeps the address on the section being read, so that a reload, a shared link or a language switch stays there. */
export function useSectionHash(): void {
  const router = useRouter();
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const update = () => {
      placedVisit = router.state.location.state.__TSR_key;
      const line = window.innerHeight / 3;
      const sections = [...document.querySelectorAll("main > section[id]")];
      // The last section is too short to reach the line: the page ends first.
      const atEnd = window.scrollY > 0 && window.scrollY + window.innerHeight >= document.body.scrollHeight - 2;
      const passed = atEnd ? sections : sections.filter((section) => section.getBoundingClientRect().top <= line);
      const hash = passed.at(-1)?.id ?? "";
      if (hash !== router.state.location.hash) {
        // The page is already there: the router must not scroll to the section's start, now or on a reload.
        void router.navigate({ to: ".", hash, replace: true, resetScroll: false, hashScrollIntoView: false });
      }
    };
    const onScroll = () => {
      clearTimeout(timer);
      timer = setTimeout(update, SETTLED_MS);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    let open = true;
    const { hash: target, state } = router.state.location;
    // Opened at a section: the text takes another height once its font arrives, and the first scroll misses.
    if (target && state.__TSR_key !== placedVisit && state.__hashScrollIntoViewOptions !== false) {
      void document.fonts?.ready.then(() => {
        if (open && router.state.location.hash === target) {
          document.getElementById(target)?.scrollIntoView();
        }
      });
    }
    return () => {
      open = false;
      clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
    };
  }, [router]);
}
