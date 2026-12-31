import { useRouter } from "@tanstack/react-router";
import { useEffect } from "react";

/** Long enough that a smooth scroll past several sections only counts where it stops. */
const SETTLED_MS = 150;

/** Keeps the address on the section being read, so that a reload, a shared link or a language switch stays there. */
export function useSectionHash(): void {
  const router = useRouter();
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const update = () => {
      const line = window.innerHeight / 3;
      const passed = [...document.querySelectorAll("main > section[id]")].filter(
        (section) => section.getBoundingClientRect().top <= line,
      );
      const hash = passed.at(-1)?.id ?? "";
      if (hash !== router.state.location.hash) {
        // The page is already there: the router must not scroll to the section's start, now or when it renders again.
        void router.navigate({ to: ".", hash, replace: true, resetScroll: false, hashScrollIntoView: false });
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
}
