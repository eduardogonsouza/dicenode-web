export type TransferKind = "agentes" | "criaturas" | "objetos" | "homebrew";

export type RawItem = Record<string, unknown>;

export interface TransferFile {
  kind: TransferKind;
  items: RawItem[];
  images: ReadonlyMap<string, string>;
}

export interface Reading<T> {
  name: string;
  detail: string;
  draft: T | null;
  warnings: string[];
  problem: string | null;
  imageName: string | null;
}
