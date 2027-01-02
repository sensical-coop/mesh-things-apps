import { playSound } from "@mtt/ui/sound";
import { useEffect, useState } from "react";
import { copyText } from "@/lib/copy-text";

/** Writes text to the clipboard; `copied` is true for 2 s afterwards. */
export function useCopy(): { copied: boolean; copy: (text: string) => void } {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) {
      return;
    }
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  return {
    copied,
    copy: (text) => {
      void copyText(text).then(() => {
        setCopied(true);
        playSound("copy");
      });
    },
  };
}
