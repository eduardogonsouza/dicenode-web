export const campaignArchiveKey = (campaignId: string) =>
  ["archive", "campaign", campaignId] as const;

export function cacheKeyFor(
  item: { campaignId?: string | null },
  collectionKey: readonly unknown[],
): readonly unknown[] {
  return item.campaignId ? campaignArchiveKey(item.campaignId) : collectionKey;
}
