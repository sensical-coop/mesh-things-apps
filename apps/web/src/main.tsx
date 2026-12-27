import { initDensity } from "@mtt/ui/density";
import { viewport } from "@mtt/ui/responsive-strategy";
import { initSound } from "@mtt/ui/sound";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createQueryClient } from "@/lib/query-client";
import { createAppRouter } from "@/router/app-router";
import { Layout } from "./layout";
import "./styles.css";

const root = document.getElementById("root");
if (!root) {
  throw new Error("missing #root");
}

// iOS never shrinks dvh for the keyboard; this reports its height as `--rs-kb`, which dialogs sit above.
viewport();
initDensity();
initSound();

createRoot(root).render(
  <StrictMode>
    <Layout router={createAppRouter()} queryClient={createQueryClient()} />
  </StrictMode>,
);
