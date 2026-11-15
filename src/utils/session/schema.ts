import { z } from "zod";

function epochMs(timestamp: string): number {
  return Date.parse(timestamp.replace(/(\.\d{3})\d+/, "$1"));
}

export const playStyleSchema = z.enum(["play", "master", "both"]);

export const profileSchema = z.object({
  id: z.string().min(1),
  email: z.string(),
  displayName: z.string().nullable(),
  hasPassword: z.boolean().optional(),
  playStyle: playStyleSchema.nullable().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const sessionSchema = z.object({
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1),
  expiresAt: z
    .union([z.number(), z.string().transform(epochMs)])
    .pipe(z.number().refine(Number.isFinite)),
  profile: profileSchema,
});
