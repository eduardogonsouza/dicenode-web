import { z } from "zod";
import { ApiError, sendRequest } from "@/api/http";
import { env } from "@/utils/env";
import { describeCrash } from "@/utils/errors/describeCrash";

const MAX_REPORTS = 5;
const nothing = z.unknown();
const reported = new Set<string>();

export function reportCrash(error: unknown) {
  if (!env.remoteEnabled || !(error instanceof Error) || error instanceof ApiError) {
    return;
  }
  const crash = describeCrash(error, window.location.pathname);
  if (reported.has(crash.message) || reported.size >= MAX_REPORTS) {
    return;
  }
  reported.add(crash.message);
  sendRequest("/client-errors", nothing, { method: "POST", body: crash }).catch(() => undefined);
}

export function watchCrashes() {
  window.addEventListener("error", (event) => reportCrash(event.error));
  window.addEventListener("unhandledrejection", (event) => reportCrash(event.reason));
}
