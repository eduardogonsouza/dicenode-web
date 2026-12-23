import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/courier-prime/400.css";
import "@fontsource/courier-prime/700.css";
import "@fontsource-variable/libre-franklin";
import "@fontsource/roboto/latin-500.css";
import "@fontsource/saira-stencil-one/400.css";
import "@/styles/tailwind.css";
import "@/styles/flows.css";
import { syncProfile } from "@/api/auth";
import { watchCrashes } from "@/api/clientErrors";
import { keepAppOffline } from "@/serviceWorker/register";
import { App } from "./App";

const root = document.getElementById("root");
if (!root) {
  throw new Error("elemento #root ausente no index.html");
}

watchCrashes();
keepAppOffline();
void syncProfile();

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
