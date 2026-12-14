import { apiFetch } from "@/api/client";
import { UPLOAD_TIMEOUT_MS } from "@/api/http";
import {
  cloudTabletopSchema,
  guestUploadSchema,
  snapshotSchema,
  tabletopVersionListSchema,
  tabletopVersionSchema,
  tabletopVersionSnapshotSchema,
} from "@/utils/cloud/schema";

export function getCloudTabletop(tabletopId: string) {
  return apiFetch(`/tabletops/${tabletopId}`, cloudTabletopSchema);
}

export function getSnapshot(tabletopId: string) {
  return apiFetch(`/tabletops/${tabletopId}/snapshot`, snapshotSchema);
}

export function putSnapshot(
  tabletopId: string,
  expectedRevision: number,
  snapshot: unknown,
  keepVersion: boolean,
) {
  return apiFetch(`/tabletops/${tabletopId}/snapshot`, cloudTabletopSchema, {
    method: "PUT",
    body: { expectedRevision, snapshot, keepVersion },
    timeoutMs: UPLOAD_TIMEOUT_MS,
  });
}

export function listTabletopVersions(tabletopId: string) {
  return apiFetch(`/tabletops/${tabletopId}/versions`, tabletopVersionListSchema);
}

export function getTabletopVersion(tabletopId: string, versionId: string) {
  return apiFetch(`/tabletops/${tabletopId}/versions/${versionId}`, tabletopVersionSnapshotSchema);
}

export function keepTabletopVersion(tabletopId: string, snapshot: unknown) {
  return apiFetch(`/tabletops/${tabletopId}/versions`, tabletopVersionSchema, {
    method: "POST",
    body: { snapshot },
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
