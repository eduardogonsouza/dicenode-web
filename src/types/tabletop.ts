import type { z } from "zod";
import type * as schema from "@/features/tabletop/model/schema";

export type Point = z.output<typeof schema.point>;
export type Segment = z.output<typeof schema.segment>;
export type TokenEntity = z.output<typeof schema.token>;
export type ObjectEntity = z.output<typeof schema.tabletopObject>;
export type FogStroke = z.output<typeof schema.fogStroke>;
export type DrawStroke = z.output<typeof schema.drawStroke>;
export type AreaTemplate = z.output<typeof schema.areaTemplate>;
export type DoorMarker = z.output<typeof schema.door>;
export type SceneFog = z.output<typeof schema.fog>;
export type TabletopScene = z.output<typeof schema.scene>;
export type TokenLibraryItem = z.output<typeof schema.tokenLibraryItem>;
export type ObjectLibraryItem = z.output<typeof schema.objectLibraryItem>;
export type AudioLibraryItem = z.output<typeof schema.audioLibraryItem>;
export type InitiativeState = z.output<typeof schema.initiative>;
export type Libraries = z.output<typeof schema.libraries>;

export type TabletopDocument = Omit<z.output<typeof schema.tabletopDocument>, "activeSceneId"> & {
  version: 2;
  activeSceneId: string;
};

export type TabletopStackEntry =
  | { kind: "token"; entity: TokenEntity; order: number; sourceIndex: number }
  | { kind: "object"; entity: ObjectEntity; order: number; sourceIndex: number };

export interface TabletopChangeSet {
  changedSceneIds: string[];
  removedSceneIds: string[];
  librariesChanged: boolean;
}

export type Direction = "forward" | "backward";

export type ScenePatch = Partial<Omit<TabletopScene, "id">>;

export type DocumentMetadata = Pick<
  TabletopDocument,
  | "title"
  | "activeSceneId"
  | "playerSceneId"
  | "tokenLibrary"
  | "objectLibrary"
  | "audioLibrary"
  | "initiative"
>;

export type EntityKind = "token" | "object";

export interface EntityRef {
  kind: EntityKind;
  id: string;
}

export type Combatant = InitiativeState["combatants"][number];

export type SceneSection = "background" | "grid" | "fog" | "lighting" | "audio";

export interface StructuralSceneChange {
  sceneId: string;
  before: TabletopScene | null;
  after: TabletopScene | null;
}

export type ReversibleDocumentCommand =
  | {
      kind: "patch-token";
      sceneId: string;
      tokenId: string;
      before: Partial<TokenEntity>;
      after: Partial<TokenEntity>;
    }
  | {
      kind: "patch-object";
      sceneId: string;
      objectId: string;
      before: Partial<ObjectEntity>;
      after: Partial<ObjectEntity>;
    }
  | { kind: "patch-scene"; sceneId: string; before: ScenePatch; after: ScenePatch }
  | { kind: "append-fog-stroke"; sceneId: string; stroke: FogStroke; index: number }
  | { kind: "append-draw-stroke"; sceneId: string; stroke: DrawStroke; index: number }
  | {
      kind: "structural";
      before: Partial<DocumentMetadata>;
      after: Partial<DocumentMetadata>;
      scenes: StructuralSceneChange[];
      beforeSceneOrder: string[];
      afterSceneOrder: string[];
    };

export type StructuralCommand = Extract<ReversibleDocumentCommand, { kind: "structural" }>;
