import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Layout } from "./layout";
import { createQueryClient } from "@/lib/query-client";
import { router } from "@/router/app-router";
import "./styles.css";

const root = document.getElementById("root");
if (!root) throw new Error("missing #root");

createRoot(root).render(
  <StrictMode>
    <Layout router={router} queryClient={createQueryClient()} />
  </StrictMode>,
);
