import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { WorklinkRoot } from "@/components/worklink/app";
import "./styles.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <WorklinkRoot />
  </StrictMode>,
);

// Offline support for the hosted build. Skipped in dev and in the single-file preview.
if (import.meta.env.PROD && import.meta.env.MODE !== "single" && "serviceWorker" in navigator && location.protocol === "https:") {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {
      /* offline support is a bonus; the app works without it */
    });
  });
}
