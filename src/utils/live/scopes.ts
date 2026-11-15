export const GUEST_SCOPE = "guest";

export function cloudScope(tabletopId: string) {
  return `cloud:${tabletopId}`;
}
