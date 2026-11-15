import { z } from "zod";

const apiBaseUrl = z
  .url({ protocol: /^https?$/ })
  .transform((url) => url.replace(/\/+$/, ""))
  .optional()
  .catch(undefined)
  .parse(import.meta.env.VITE_API_BASE_URL || undefined);

export const env = {
  apiBaseUrl: apiBaseUrl ?? null,
  remoteEnabled: apiBaseUrl !== undefined,
};
