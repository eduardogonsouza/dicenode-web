import type { TokenImage } from "@/hooks/tabletop/useTokenVariants";
import type { z } from "zod";
import type * as schema from "@/utils/live/protocol";
import type { Point, TabletopScene, TokenDisplay } from "@/types/tabletop";

export type LiveCamera = z.output<typeof schema.cameraSchema>;
export type PeerMessage = z.output<typeof schema.peerMessageSchema>;
export type LiveInitiative = z.output<typeof schema.liveInitiativeSchema>;
export type SnapshotMessage = z.output<typeof schema.snapshotMessageSchema>;
export type MoveMessage = z.output<typeof schema.moveMessageSchema>;
export type DragMessage = z.output<typeof schema.dragMessageSchema>;
export type HoldMessage = z.output<typeof schema.holdMessageSchema>;
export type DragDeniedMessage = z.output<typeof schema.dragDeniedMessageSchema>;
export type TokenPatchMessage = z.output<typeof schema.tokenPatchMessageSchema>;
export type TokenPool = (typeof schema.TOKEN_POOLS)[number];
export type LiveRuler = z.output<typeof schema.rulerSchema>;
export type LiveClock = z.output<typeof schema.liveClockSchema>;
export type LiveResource = z.output<typeof schema.liveResourceSchema>;
export type LivePoll = z.output<typeof schema.pollSchema>;
export type LiveSoundtrack = z.output<typeof schema.soundtrackSchema>;
export type DrawRequestMessage = z.output<typeof schema.drawRequestMessageSchema>;

export type LiveRole = "master" | "player" | "peer";

export type LiveStatus = "local" | "connecting" | "online" | "offline" | "unauthorized" | "denied";

export interface LiveConnection {
  status: LiveStatus;
  retryAt: number | null;
}

export interface LiveTarget {
  scope: string;
  tabletopId: string | null;
}

export interface LiveSettings {
  followMaster: boolean;
  ownTokensMovable: boolean;
  playersDraw: boolean;
  playerSound: boolean;
}

export interface LivePlayer {
  clientId: string;
  name: string;
  userId: string | null;
  seenAt: number;
  pendingImages?: number;
}

export interface LivePointer {
  clientId: string;
  name: string;
  x: number;
  y: number;
}

export interface LivePing {
  id: string;
  x: number;
  y: number;
}

export interface LiveSketch {
  id: string;
  points: Point[];
  color: string;
  size: number;
}

export type LiveImageStatus = "loading" | "unavailable";

export interface LiveImageKeys {
  background: string | null;
  tokens: ReadonlyMap<string, string>;
  objects: ReadonlyMap<string, string>;
}

export interface LiveView {
  revision: number;
  title: string;
  sceneNumber: string;
  scene: TabletopScene;
  objectImages: ReadonlyMap<string, string | null>;
  tokenImages: ReadonlyMap<string, TokenImage>;
  initiative: LiveInitiative | null;
  camera: LiveCamera | null;
  ownTokensMovable: boolean;
  pause: string | null;
  ruler: LiveRuler | null;
  clocks: LiveClock[];
  resources: LiveResource[];
  poll: LivePoll | null;
  highlight: string | null;
  playersDraw: boolean;
  soundtrack: LiveSoundtrack | null;
  display: TokenDisplay;
  pendingImages: ReadonlySet<string>;
  unavailableImages: ReadonlySet<string>;
  imageKeys: LiveImageKeys;
}
