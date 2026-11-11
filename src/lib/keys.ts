export const IS_MAC =
  typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.userAgent);

export function keyLabel(keys: string, mac = IS_MAC) {
  return mac ? keys.replaceAll("Ctrl+", "⌘").replaceAll("Shift+", "⇧") : keys;
}
