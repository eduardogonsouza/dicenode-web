import { skipToken, useQuery } from "@tanstack/react-query";
import { getSnapshot } from "@/api/cloud";
import { queryKeys } from "@/hooks/campaigns/queries";
import { bindAssetLinks } from "@/utils/cloud/assetLinks";
import { resolveSnapshot } from "@/utils/cloud/assets";
import { getSession } from "@/utils/session/store";

async function readScenes(tabletopId: string) {
  const { snapshot } = await getSnapshot(tabletopId);
  if (snapshot == null) return null;
  bindAssetLinks(getSession()?.profile.id ?? null);
  return resolveSnapshot(snapshot, tabletopId);
}

export function useCampaignScenes(tabletopId: string | null) {
  const query = useQuery({
    queryKey: queryKeys.scenes(tabletopId),
    queryFn: tabletopId ? () => readScenes(tabletopId) : skipToken,
    refetchInterval: false,
  });
  const document = query.data ?? null;
  return {
    query,
    document,
    scenes: document?.scenes ?? [],
    activeSceneId: document?.activeSceneId ?? null,
  };
}
