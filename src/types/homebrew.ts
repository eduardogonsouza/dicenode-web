export type HomebrewKind = "weapon" | "item" | "power" | "ritual";

export interface HomebrewDraft {
  kind: HomebrewKind;
  name: string;
  data: Record<string, unknown>;
}
