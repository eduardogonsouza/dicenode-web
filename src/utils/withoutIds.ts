const hasId = (item: unknown, ids: readonly string[]) =>
  typeof item === "object" &&
  item !== null &&
  "id" in item &&
  typeof item.id === "string" &&
  ids.includes(item.id);

const withoutItems = (items: unknown[], ids: readonly string[]) =>
  items.some((item) => hasId(item, ids)) ? items.filter((item) => !hasId(item, ids)) : items;

export function withoutIds(data: unknown, ids: readonly string[]): unknown {
  if (Array.isArray(data)) return withoutItems(data, ids);
  if (typeof data !== "object" || data === null) return data;
  const before = Object.entries(data);
  const after = before.map(([key, value]): [string, unknown] => [
    key,
    Array.isArray(value) ? withoutItems(value, ids) : value,
  ]);
  return after.some(([, value], index) => value !== before[index]?.[1])
    ? Object.fromEntries(after)
    : data;
}
