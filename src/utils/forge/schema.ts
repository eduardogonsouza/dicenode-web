import { z } from "zod";

const FORGE_KINDS = ["pdf", "image", "text", "markdown"] as const;

export const forgeDocumentSchema = z.object({
  id: z.string(),
  campaignId: z.string(),
  uploadedBy: z.string().nullable(),
  title: z.string(),
  kind: z.enum(FORGE_KINDS),
  contentType: z.string(),
  sizeBytes: z.number(),
  createdAt: z.string(),
  url: z.string().optional(),
  shared: z.boolean().default(true),
  editable: z.boolean().default(false),
  revision: z.number().int().default(1),
  designUrl: z.string().optional(),
});

export const forgeListSchema = z.object({
  documents: z.array(forgeDocumentSchema),
  canEdit: z.boolean(),
  expiresInSeconds: z.number(),
});
