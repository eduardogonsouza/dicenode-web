const hasId = (item: unknown, ids: readonly string[]) =>
  typeof item === "object" &&
  item !== null &&
  "id" in item &&
  typeof item.id === "string" &&
  ids.includes(item.id);

export function withoutIds(data: unknown, ids: readonly string[]): unknown {
  if (Array.isArray(data)) return data.filter((item) => !hasId(item, ids));
  if (typeof data !== "object" || data === null) return data;
  return Object.fromEntries(
    Object.entries(data).map(([key, value]) => [
      key,
      Array.isArray(value) ? withoutIds(value, ids) : value,
    ]),
  );
}
