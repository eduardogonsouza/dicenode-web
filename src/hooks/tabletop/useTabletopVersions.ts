import { skipToken, useQuery } from "@tanstack/react-query";
import { listTabletopVersions } from "@/api/cloud";

export const versionKeys = {
  list: (tabletopId: string) => ["tabletop-versions", tabletopId],
} as const;

export function useTabletopVersions(tabletopId: string, open: boolean) {
  return useQuery({
    queryKey: versionKeys.list(tabletopId),
    queryFn: open ? () => listTabletopVersions(tabletopId) : skipToken,
    staleTime: 0,
  });
}
