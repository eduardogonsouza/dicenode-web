import { z } from "zod";
import { apiFetch } from "@/api/client";
import { sendRequest } from "@/api/http";
import type { CampaignDraft, MemberRole } from "@/types/campaigns";
import {
  acceptedInviteSchema,
  campaignListSchema,
  campaignSchema,
  createdInviteSchema,
  inviteListSchema,
  invitePreviewSchema,
  memberListSchema,
  memberSchema,
  sessionSchema,
  tabletopListSchema,
  tabletopSchema,
  taskListSchema,
  taskSchema,
} from "@/utils/campaigns/schema";

const nothing = z.unknown();

export async function listCampaigns(trash = false) {
  const { campaigns } = await apiFetch(
    trash ? "/campaigns?trash=true" : "/campaigns",
    campaignListSchema,
  );
  return campaigns;
}

export function createCampaign(draft: CampaignDraft) {
  return apiFetch("/campaigns", campaignSchema, { method: "POST", body: draft });
}

export function updateCampaign(id: string, draft: CampaignDraft) {
  return apiFetch(`/campaigns/${id}`, campaignSchema, { method: "PATCH", body: draft });
}

export function restoreCampaign(id: string) {
  return apiFetch(`/campaigns/${id}/restore`, campaignSchema, { method: "POST" });
}

export async function deleteCampaign(id: string, permanent = false) {
  await apiFetch(`/campaigns/${id}${permanent ? "?permanent=true" : ""}`, nothing, {
    method: "DELETE",
  });
}

export function getSession(campaignId: string) {
  return apiFetch(`/campaigns/${campaignId}/session`, sessionSchema);
}

export function scheduleSession(campaignId: string, at: string | null) {
  return apiFetch(`/campaigns/${campaignId}/session`, sessionSchema, {
    method: "PUT",
    body: { at },
  });
}

export function answerSession(campaignId: string, going: boolean) {
  return apiFetch(`/campaigns/${campaignId}/session/answer`, sessionSchema, {
    method: "PUT",
    body: { going },
  });
}

export async function listTasks(campaignId: string) {
  const { tasks } = await apiFetch(`/campaigns/${campaignId}/tasks`, taskListSchema);
  return tasks;
}

export function createTask(campaignId: string, body: string) {
  return apiFetch(`/campaigns/${campaignId}/tasks`, taskSchema, { method: "POST", body: { body } });
}

export function checkTask(campaignId: string, taskId: string, done: boolean) {
  return apiFetch(`/campaigns/${campaignId}/tasks/${taskId}`, taskSchema, {
    method: "PATCH",
    body: { done },
  });
}

export async function deleteTask(campaignId: string, taskId: string) {
  await apiFetch(`/campaigns/${campaignId}/tasks/${taskId}`, nothing, { method: "DELETE" });
}

export function getTabletop(id: string) {
  return apiFetch(`/tabletops/${id}`, tabletopSchema);
}

export async function listTrashedTabletops() {
  const { tabletops } = await apiFetch("/tabletops/trash", tabletopListSchema);
  return tabletops;
}

export function createTabletop(campaignId: string, name: string) {
  return apiFetch(`/campaigns/${campaignId}/tabletops`, tabletopSchema, {
    method: "POST",
    body: { name },
  });
}

export function renameTabletop(id: string, name: string) {
  return apiFetch(`/tabletops/${id}`, tabletopSchema, { method: "PATCH", body: { name } });
}

export function setTabletopCover(id: string, assetId: string | null) {
  return apiFetch(`/tabletops/${id}/cover`, tabletopSchema, { method: "PUT", body: { assetId } });
}

export function restoreTabletop(id: string) {
  return apiFetch(`/tabletops/${id}/restore`, tabletopSchema, { method: "POST" });
}

export async function deleteTabletop(id: string, permanent = false) {
  await apiFetch(`/tabletops/${id}${permanent ? "?permanent=true" : ""}`, nothing, {
    method: "DELETE",
  });
}

export async function listMembers(campaignId: string) {
  const { members } = await apiFetch(`/campaigns/${campaignId}/members`, memberListSchema);
  return members;
}

export function updateMemberRole(campaignId: string, userId: string, role: MemberRole) {
  return apiFetch(`/campaigns/${campaignId}/members/${userId}`, memberSchema, {
    method: "PATCH",
    body: { role },
  });
}

export async function removeMember(campaignId: string, userId: string) {
  await apiFetch(`/campaigns/${campaignId}/members/${userId}`, nothing, { method: "DELETE" });
}

export async function listInvites(campaignId: string) {
  const { invites } = await apiFetch(`/campaigns/${campaignId}/invites`, inviteListSchema);
  return invites;
}

export function createInvite(campaignId: string, email: string | null) {
  return apiFetch(`/campaigns/${campaignId}/invites`, createdInviteSchema, {
    method: "POST",
    body: email ? { email } : {},
  });
}

export async function revokeInvite(id: string) {
  await apiFetch(`/invites/${id}`, nothing, { method: "DELETE" });
}

export function previewInvite(token: string) {
  return sendRequest(`/invites/${token}`, invitePreviewSchema);
}

export function acceptInvite(token: string) {
  return apiFetch(`/invites/${token}/accept`, acceptedInviteSchema, { method: "POST" });
}
