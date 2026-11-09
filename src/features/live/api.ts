import { signedAssetsSchema } from "@/features/archive/schema";
import { apiFetch } from "@/lib/api/client";

export function signTabletopAssets(tabletopId: string, assetIds: string[]) {
  return apiFetch(`/tabletops/${tabletopId}/assets/sign`, signedAssetsSchema, {
    method: "POST",
    body: { assetIds },
  });
}
