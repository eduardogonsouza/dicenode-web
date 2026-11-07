export interface CreatureAttack {
  id: string;
  name: string;
  bonus: number;
  damage: string;
  notes: string;
}

export type ResourceMode = "pe-san" | "pd";

export type FieldKind = "text" | "number" | "textarea" | "select";

export interface FieldSpec {
  key: string;
  label: string;
  kind: FieldKind;
  min?: number;
  max?: number;
  hint?: string;
  placeholder?: string;
  wide?: boolean;
  options?: Array<{ value: string; label: string }>;
}

export interface GroupSpec {
  title: string;
  note?: string;
  fields: FieldSpec[];
}

export interface SystemSpec {
  id: string;
  name: string;
  groups: GroupSpec[];
  summaryKeys: string[];
}
