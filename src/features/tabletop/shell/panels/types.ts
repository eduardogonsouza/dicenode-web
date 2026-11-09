import type { ReversibleDocumentCommand, TabletopDocument } from "@/types/tabletop";

export type EditDocument = (
  build: (document: TabletopDocument) => ReversibleDocumentCommand | null,
) => void;
