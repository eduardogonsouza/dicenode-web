import { createContext, useContext, type ReactNode } from "react";

const AssetScopeContext = createContext<string | null>(null);

export function AssetScope({
  campaignId,
  children,
}: {
  campaignId: string | null;
  children: ReactNode;
}) {
  return <AssetScopeContext value={campaignId}>{children}</AssetScopeContext>;
}

export function useAssetScope() {
  return useContext(AssetScopeContext);
}
