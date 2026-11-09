const MASK = "***";

export function matchesEmailHint(email: string, hint: string): boolean {
  const maskAt = hint.indexOf(MASK);
  if (maskAt < 0 || !hint.includes("@")) {
    return true;
  }
  const normalized = email.trim().toLowerCase();
  const prefix = hint.slice(0, maskAt).toLowerCase();
  const domain = hint.slice(maskAt + MASK.length).toLowerCase();
  const at = normalized.lastIndexOf("@");
  return at > 0 && normalized.slice(0, at).startsWith(prefix) && normalized.slice(at) === domain;
}
