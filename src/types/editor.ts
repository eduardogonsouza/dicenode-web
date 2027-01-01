import type { BlockSheet } from "@/types/blockSheet";
import type { ArchiveVariant } from "@/utils/tabletop/model/tokenVariants";
import type { createEditorStore } from "@/utils/tabletop/editor/store";
import type { Creature } from "@/types/archive";
import type { Campaign } from "@/types/campaigns";
import type { VitalsDiff } from "@/utils/characters/vitalsDiff";
import type { CharacterData, CharacterVitals } from "@/types/character";
import type { OrdemCatalog } from "@/types/ordem";
import type { SyncStatus } from "@/types/cloud";
import type { RollRequest } from "@/types/dice";
import type { LiveTarget } from "@/types/live";
import type {
  AreaTemplate,
  EntityKind,
  FogStroke,
  ImageId,
  ObjectEntity,
  ObjectLibraryItem,
  Point,
  ReversibleDocumentCommand,
  ShapeKind,
  TabletopDocument,
  TokenEntity,
  TokenLibraryItem,
  TriggerRules,
} from "@/types/tabletop";

export type ToolId =
  | "select"
  | "pan"
  | "token"
  | "fog"
  | "draw"
  | "erase"
  | "measure"
  | "door"
  | "template"
  | "stamp"
  | "text"
  | "shape";

export type EraseMode = "piece" | "stroke";

export type DrawMode = "all" | "master" | "fade";

export type DoorAction = "open" | "lock" | "secret";

export type Audience = "master" | "players";

export type ResourcePool = "hp" | "pe" | "san" | "pd";

export interface EditorSnapshot {
  document: TabletopDocument;
  canUndo: boolean;
  canRedo: boolean;
}

export type ChangeOrigin = "local" | "peer";

export type DocumentChangeListener = (
  before: TabletopDocument,
  after: TabletopDocument,
  command: ReversibleDocumentCommand | null,
  origin: ChangeOrigin,
) => void;

export type EditorStore = ReturnType<typeof createEditorStore>;

export type SaveStatus = "ok" | "failed" | "unavailable";

export interface ToolSettings {
  fogMode: FogStroke["mode"];
  fogShape: FogStroke["shape"];
  fogSize: number;
  drawColor: string;
  drawSize: number;
  drawMode: DrawMode;
  eraseMode: EraseMode;
  eraseSize: number;
  templateShape: AreaTemplate["shape"];
  templateColor: string;
  templateLabel: string;
  doorAction: DoorAction;
  stampIcon: string;
  stampColor: string;
  templateKind: "area" | "trigger";
  trigger: TriggerRules;
  mapText: string;
  textSize: number;
  textColor: string;
  shapeKind: ShapeKind;
  shapeColor: string;
  shapeFill: boolean;
}

export type DockPanelId =
  "library" | "scene" | "layers" | "initiative" | "clocks" | "dice" | "audio" | "monitor" | "forge";

export interface AccountLibraryEntry {
  id: string;
  kind: EntityKind;
  name: string;
  image: string | null;
  source: string;
}

export interface AccountLibrary {
  entries: AccountLibraryEntry[];
  ready: boolean;
  campaignId: string | null;
  creatures: ReadonlyMap<string, Creature>;
  sourceVariants?: (source: {
    creatureId?: string;
    characterId?: string;
  }) => ArchiveVariant[] | null;
  tokenInit: (item: TokenLibraryItem) => Partial<TokenEntity>;
  materialize: (
    kind: EntityKind,
    id: string,
  ) => Promise<{
    item: TokenLibraryItem | ObjectLibraryItem;
    images: Record<ImageId, string>;
  } | null>;
}

export interface CreatureLinks {
  creatures: ReadonlyMap<string, Creature>;
  campaignId: string | null;
  onRoll: (request: RollRequest, damageText?: string) => void;
}

export interface CloudControls {
  status: SyncStatus;
  pendingImages: number;
  onSyncNow: () => void;
}

export interface TokenSheet {
  id: string;
  name: string;
  loadImage?: () => Promise<string | null>;
}

interface LinkedSheetBase {
  name: string;
  player?: string | null;
  revision: number;
}

export interface LinkedOrdemSheet extends LinkedSheetBase {
  kind?: "ordem";
  data: CharacterData;
  max: CharacterVitals | null;
}

export interface LinkedBlockSheet extends LinkedSheetBase {
  kind: "blocks";
  system: string;
  data: BlockSheet;
  source: unknown;
}

export type LinkedSheet = LinkedOrdemSheet | LinkedBlockSheet;

export type LinkedSheets = ReadonlyMap<string, LinkedSheet | "unavailable">;

export interface LinkedTarget {
  characterId: string;
  max: CharacterVitals | null;
}

export interface LinkedVitals {
  push: (characterId: string, diff: VitalsDiff) => void;
  damage: (characterIds: readonly string[], amount: number) => () => void;
}

export interface SheetLinks {
  sheets: LinkedSheets;
  catalog: OrdemCatalog;
  resource: Campaign["resource"];
  system: string;
  vitals: LinkedVitals;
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
  assetIdOf?: (key: string) => string | undefined;
  assetVersion?: number;
  pendingImages?: number;
  leading?: boolean;
  sounding?: boolean;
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
  | { kind: "erase"; points: Point[]; size: number }
  | { kind: "template"; template: Omit<AreaTemplate, "id"> }
  | { kind: "door"; points: [Point, Point] }
  | { kind: "measure"; from: Point; to: Point }
  | { kind: "marquee"; from: Point; to: Point }
  | { kind: "shape"; object: ObjectEntity };

export type EditorAction =
  | { type: "tool"; tool: ToolId }
  | { type: "tokenPose"; index: number }
  | { type: "nextVariant" }
  | { type: "mirror"; axis: "mirrorX" | "mirrorY" }
  | { type: "undo" }
  | { type: "redo" }
  | { type: "delete" }
  | { type: "nudge"; dx: number; dy: number }
  | { type: "escape" }
  | { type: "zoom"; factor: number }
  | { type: "resetView" }
  | { type: "frameSelection" }
  | { type: "toggleLabels" }
  | { type: "toggleLock" }
  | { type: "toggleVisible" }
  | { type: "rotate"; degrees: number }
  | { type: "copy" }
  | { type: "paste" }
  | { type: "palette" }
  | { type: "find" }
  | { type: "playerView" }
  | { type: "stopSound" }
  | { type: "help" }
  | { type: "selectAll" };

export interface LoadedTabletop {
  document: TabletopDocument;
  unsaved: boolean;
  storage: "available" | "unavailable";
  converted?: boolean;
}

export interface StoredTabletop {
  document: TabletopDocument | null;
  unsaved: boolean;
  storage: "available" | "unavailable";
  converted: boolean;
}

export interface EncodedImage {
  name: string;
  blob: Blob;
  width: number;
  height: number;
}
