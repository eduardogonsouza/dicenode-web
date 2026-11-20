import type { z } from "zod";
import type * as schema from "@/utils/live/protocol";
import type { TabletopScene } from "./tabletop";

export type LiveCamera = z.output<typeof schema.cameraSchema>;
export type LiveInitiative = z.output<typeof schema.liveInitiativeSchema>;
export type SnapshotMessage = z.output<typeof schema.snapshotMessageSchema>;
export type MoveMessage = z.output<typeof schema.moveMessageSchema>;
export type MoveRequestMessage = z.output<typeof schema.moveRequestMessageSchema>;
export type TokenPatchMessage = z.output<typeof schema.tokenPatchMessageSchema>;
export type TokenPool = (typeof schema.TOKEN_POOLS)[number];

export type LiveRole = "master" | "player";

export type LiveStatus = "local" | "connecting" | "online" | "offline" | "unauthorized";

export interface LiveTarget {
  scope: string;
  tabletopId: string | null;
}

export interface LiveSettings {
  followMaster: boolean;
  ownTokensMovable: boolean;
}

export interface LivePlayer {
  clientId: string;
  name: string;
  userId: string | null;
  seenAt: number;
}

export interface LivePointer {
  clientId: string;
  name: string;
  x: number;
  y: number;
}

export interface LiveView {
  revision: number;
  title: string;
  sceneNumber: string;
  scene: TabletopScene;
  objectImages: ReadonlyMap<string, string | null>;
  initiative: LiveInitiative | null;
  camera: LiveCamera | null;
  ownTokensMovable: boolean;
}
