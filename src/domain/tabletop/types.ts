export type BackgroundFit = "cover" | "contain" | "stretch";
export type TokenFrame = "circle" | "square" | "none";
export type ObjectLayer = "below-tokens" | "above-tokens";
export type FogShape = "brush" | "rectangle" | "ellipse";
export type AreaTemplateShape = "cone" | "circle" | "line" | "square";
export type AudioTrackKind = "music" | "sfx";

export interface Point {
  x: number;
  y: number;
}

export interface WorldSize {
  width: 1600;
  height: 1000;
}

export interface ResourcePool {
  current: number;
  max: number;
}

export interface BackgroundSettings {
  color: string;
  imageDataUrl: string | null;
  imageName: string | null;
  fit: BackgroundFit;
}

export interface GridSettings {
  visible: boolean;
  size: number;
  color: string;
  opacity: number;
  metersPerCell: number;
}

export interface TokenEntity {
  id: string;
  name: string;
  x: number;
  y: number;
  size: number;
  rotation: number;
  color: string;
  imageDataUrl: string | null;
  variants: string[];
  visible: boolean;
  locked: boolean;
  opacity: number;
  mirrorX: boolean;
  mirrorY: boolean;
  frame: TokenFrame;
  showLabel: boolean;
  libraryId: string | null;
  stackOrder?: number;
  conditions?: string[];
  hp?: ResourcePool;
  pe?: ResourcePool;
  san?: ResourcePool;
  pd?: ResourcePool;
  hpHiddenFromPlayers?: boolean;
  groupId?: string;
  creatureId?: string;
}

export interface ObjectEntity {
  id: string;
  libraryId: string;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  visible: boolean;
  locked: boolean;
  opacity: number;
  mirrorX: boolean;
  mirrorY: boolean;
  lockAspectRatio: boolean;
  layer: ObjectLayer;
  stackOrder?: number;
}

export interface FogStroke {
  id: string;
  mode: "hide" | "reveal";
  shape: FogShape;
  points: Point[];
  size: number;
}

export interface SceneFog {
  baseHidden: boolean;
  strokes: FogStroke[];
  exploration: boolean;
  explored: FogStroke[];
}

export type Segment = [Point, Point];

export interface AreaTemplate {
  id: string;
  shape: AreaTemplateShape;
  points: Segment;
  color: string;
  size: number;
}

export interface DoorMarker {
  id: string;
  points: Segment;
  open: boolean;
}

export interface DrawStroke {
  id: string;
  color: string;
  size: number;
  points: Point[];
}

export interface SceneLighting {
  darkness: number;
  color: string;
}

export interface SceneAudio {
  trackId: string | null;
  volume: number;
  playlist: string[];
  shuffle: boolean;
}

export interface TabletopScene {
  id: string;
  name: string;
  world: WorldSize;
  background: BackgroundSettings;
  grid: GridSettings;
  objects: ObjectEntity[];
  tokens: TokenEntity[];
  fog: SceneFog;
  drawings: DrawStroke[];
  templates: AreaTemplate[];
  doors: DoorMarker[];
  lighting: SceneLighting;
  audio: SceneAudio;
}

export type SceneContent = Omit<TabletopScene, "id" | "name">;

export interface InitiativeItem {
  id: string;
  tokenId?: string;
  name: string;
  score: number;
  hp?: ResourcePool;
  conditions?: string[];
  color?: string;
}

export interface InitiativeState {
  combatants: InitiativeItem[];
  round: number;
  currentTurnIndex: number;
}

export interface TokenLibraryItem {
  id: string;
  name: string;
  imageDataUrl: string | null;
  variants: string[];
  color: string;
  frame: TokenFrame;
  opacity: number;
  defaultSize: number;
  rotation: number;
  mirrorX: boolean;
  mirrorY: boolean;
  showLabel: boolean;
  creatureId?: string;
}

export interface ObjectLibraryItem {
  id: string;
  name: string;
  imageDataUrl: string | null;
  defaultWidth: number;
  defaultHeight: number;
  defaultLayer: ObjectLayer;
  lockAspectRatio: boolean;
}

export interface AudioLibraryItem {
  id: string;
  name: string;
  kind: AudioTrackKind;
  url: string | null;
  blobId: string | null;
  volume: number;
  loop: boolean;
}

export interface TabletopDocument {
  version: 2;
  title: string;
  scenes: TabletopScene[];
  activeSceneId: string;
  playerSceneId: string | null;
  tokenLibrary: TokenLibraryItem[];
  objectLibrary: ObjectLibraryItem[];
  audioLibrary: AudioLibraryItem[];
  initiative: InitiativeState;
  updatedAt: string;
}
