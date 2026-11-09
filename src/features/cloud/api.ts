import { apiFetch } from "@/lib/api/client";
import { UPLOAD_TIMEOUT_MS } from "@/lib/api/http";
import { cloudTabletopSchema, guestUploadSchema, snapshotSchema } from "./schema";

export function getCloudTabletop(tabletopId: string) {
  return apiFetch(`/tabletops/${tabletopId}`, cloudTabletopSchema);
}

export function getSnapshot(tabletopId: string) {
  return apiFetch(`/tabletops/${tabletopId}/snapshot`, snapshotSchema);
}

export function putSnapshot(tabletopId: string, expectedRevision: number, snapshot: unknown) {
  return apiFetch(`/tabletops/${tabletopId}/snapshot`, cloudTabletopSchema, {
    method: "PUT",
    body: { expectedRevision, snapshot },
    timeoutMs: UPLOAD_TIMEOUT_MS,
  });
}

export function uploadGuestCampaign(
  campaignName: string,
  tabletopName: string,
  snapshot: unknown,
  idempotencyKey: string,
) {
  return apiFetch("/guest/upload-campaign", guestUploadSchema, {
    method: "POST",
    body: { campaign: { name: campaignName }, tabletops: [{ name: tabletopName, snapshot }] },
    headers: { "Idempotency-Key": idempotencyKey },
    timeoutMs: UPLOAD_TIMEOUT_MS,
  });
}
