import { signedAssetsSchema } from "@/utils/archive/schema";
import { apiFetch } from "@/api/client";

export function signTabletopAssets(tabletopId: string, assetIds: string[]) {
  return apiFetch(`/tabletops/${tabletopId}/assets/sign`, signedAssetsSchema, {
    method: "POST",
    body: { assetIds },
  });
}
