export type HomebrewKind =
  "weapon" | "item" | "power" | "ritual" | "condition" | "upgrade" | "origin" | "class" | "trail";

export interface HomebrewDraft {
  kind: HomebrewKind;
  name: string;
  data: Record<string, unknown>;
}
