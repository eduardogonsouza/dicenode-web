import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/courier-prime/400.css";
import "@fontsource/courier-prime/700.css";
import "@fontsource-variable/libre-franklin";
import "@fontsource/kalam/700.css";
import "@fontsource/roboto/latin-500.css";
import "@fontsource/saira-stencil-one/400.css";
import "@/styles/base.scss";
import { syncProfile } from "@/api/auth";
import { App } from "./App";

const root = document.getElementById("root");
if (!root) {
  throw new Error("elemento #root ausente no index.html");
}

void syncProfile();

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
