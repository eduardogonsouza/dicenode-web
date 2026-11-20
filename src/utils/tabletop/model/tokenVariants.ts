import { z } from "zod";
import type { TokenEntity } from "@/types/tabletop";

export const TOKEN_POSE_SLOTS = 4;

const sourceSchema = z.object({
  tokenVariantAssetIds: z.array(z.uuid()).catch([]),
});

export function tokenVariantIds(data: unknown): string[] {
  return [...new Set(sourceSchema.safeParse(data).data?.tokenVariantAssetIds ?? [])].slice(
    0,
    TOKEN_POSE_SLOTS,
  );
}

export function tokenPoses(token: TokenEntity, shared: readonly string[] = []) {
  const local = token.variants.length ? token.variants : token.imageDataUrl ? [token.imageDataUrl] : [];
  return [...new Set([...shared, ...local])];
}

