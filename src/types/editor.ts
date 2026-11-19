import type { createEditorStore } from "@/utils/tabletop/editor/store";
import type { SyncStatus } from "./cloud";
import type { RollRequest } from "./dice";
import type { LiveTarget } from "./live";
import type {
  AreaTemplate,
  EntityKind,
  FogStroke,
  ObjectLibraryItem,
  Point,
  ReversibleDocumentCommand,
  TabletopDocument,
  TokenLibraryItem,
} from "./tabletop";

export type ToolId =
  "select" | "pan" | "token" | "fog" | "draw" | "measure" | "door" | "template" | "stamp";

export type Audience = "master" | "players";

export type ResourcePool = "hp" | "pe" | "san" | "pd";

export interface EditorSnapshot {
  document: TabletopDocument;
  canUndo: boolean;
  canRedo: boolean;
}

export type DocumentChangeListener = (
  before: TabletopDocument,
  after: TabletopDocument,
  command: ReversibleDocumentCommand | null,
) => void;

export type EditorStore = ReturnType<typeof createEditorStore>;

export type SaveStatus = "ok" | "failed" | "unavailable";

export interface ToolSettings {
  fogMode: FogStroke["mode"];
  fogShape: FogStroke["shape"];
  fogSize: number;
  drawColor: string;
  drawSize: number;
  templateShape: AreaTemplate["shape"];
  stampIcon: string;
  stampColor: string;
}

export type DockPanelId =
  | "inspector"
  | "library"
  | "scene"
  | "layers"
  | "initiative"
  | "dice"
  | "audio"
  | "monitor"
  | "dossier";

export interface DossierContext {
  creatureId: string | null;
  tokenName: string | null;
  onRoll: (request: RollRequest) => void;
}

export interface AccountLibraryEntry {
  id: string;
  kind: EntityKind;
  name: string;
  image: string | null;
  source: string;
}

export interface AccountLibrary {
  entries: AccountLibraryEntry[];
  materialize: (
    kind: EntityKind,
    id: string,
  ) => Promise<TokenLibraryItem | ObjectLibraryItem | null>;
}

export interface CloudControls {
  status: SyncStatus;
  onSyncNow: () => void;
}

export interface TokenSheet {
  id: string;
  name: string;
  loadImage?: () => Promise<string | null>;
}

export interface TokenOwner {
  id: string;
  name: string;
  avatarUrl?: string;
  sheets: TokenSheet[];
}

export interface LiveHost {
  target: LiveTarget;
  playersPath: string;
  owners?: TokenOwner[];
  assetIdOf?: (image: string) => string | undefined;
  assetVersion?: number;
  onMissingAssets?: () => void;
}

export interface MenuExtra {
  label: string;
  run: () => void;
}

export interface LibraryDrop {
  kind: EntityKind;
  id: string;
}

export interface Insets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface Viewport {
  x: number;
  y: number;
  zoom: number;
}

export type Draft =
  | { kind: "fog"; stroke: FogStroke }
  | { kind: "draw"; points: Point[]; color: string; size: number }
  | { kind: "template"; template: Omit<AreaTemplate, "id"> }
  | { kind: "door"; points: [Point, Point] }
  | { kind: "measure"; from: Point; to: Point }
  | { kind: "marquee"; from: Point; to: Point };

export type EditorAction =
  | { type: "tool"; tool: ToolId }
  | { type: "undo" }
  | { type: "redo" }
  | { type: "delete" }
  | { type: "nudge"; dx: number; dy: number }
  | { type: "escape" }
  | { type: "zoom"; factor: number }
  | { type: "resetView" }
  | { type: "palette" }
  | { type: "help" }
  | { type: "selectAll" };

export interface LoadedTabletop {
  document: TabletopDocument;
  unsaved: boolean;
  storage: "available" | "unavailable";
}

export interface StoredTabletop {
  document: TabletopDocument | null;
  unsaved: boolean;
  storage: "available" | "unavailable";
}

export interface EncodedImage {
  name: string;
  blob: Blob;
  width: number;
  height: number;
}
