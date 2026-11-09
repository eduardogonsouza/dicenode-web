import { redirect, type LoaderFunctionArgs } from "react-router";
import { readLocalTabletop } from "@/features/tabletop/editor/session";
import { normalizeTabletopDocument } from "@/features/tabletop/model/schema";
import { createId } from "@/lib/id";
import { ApiError } from "@/lib/api/http";
import { getSession } from "@/lib/session/store";
import type { LoadedCloudTabletop } from "@/types/cloud";
import { getSnapshot } from "./api";
import { resolveSnapshot } from "./assets";
import { readSyncMemory, writeSyncMemory } from "./memory";
import { decideOpening } from "./sync";

export function cloudScope(tabletopId: string) {
  return `cloud:${tabletopId}`;
}

export function blankTabletop(title: string) {
  const sceneId = createId("scene");
  return normalizeTabletopDocument({
    title,
    scenes: [{ id: sceneId, name: "Cena 1" }],
    playerSceneId: sceneId,
  });
}

export async function loadCloudTabletop({
  params,
}: LoaderFunctionArgs): Promise<LoadedCloudTabletop> {
  const session = getSession();
  if (!session) {
    throw redirect("/");
  }
  const tabletopId = params.tabletopId ?? "";
  const userId = session.profile.id;
  const local = await readLocalTabletop(cloudScope(tabletopId));
  const memory = readSyncMemory(tabletopId);
  const mine = local.document && memory?.userId === userId ? memory : null;
  const kept = (document: NonNullable<typeof local.document>) => ({
    document,
    unsaved: local.unsaved,
    storage: local.storage,
  });

  let remote;
  try {
    remote = await getSnapshot(tabletopId);
  } catch (error) {
    if (error instanceof ApiError && error.status === 0 && local.document && mine) {
      return {
        tabletopId,
        name: local.document.title,
        campaignId: null,
        userId,
        loaded: kept(local.document),
        revision: mine.revision,
        dirty: mine.dirty,
        conflict: false,
        offline: true,
      };
    }
    throw error;
  }

  const base = {
    tabletopId,
    name: remote.name,
    campaignId: remote.campaignId,
    userId,
    offline: false,
  };
  const opening = decideOpening({
    userId,
    memory,
    hasLocal: local.document !== null,
    serverRevision: remote.revision,
    serverHasSnapshot: remote.snapshot != null,
  });
  if ((opening === "local" || opening === "conflict") && local.document && mine) {
    return {
      ...base,
      loaded: kept(local.document),
      revision: mine.revision,
      dirty: mine.dirty,
      conflict: opening === "conflict",
    };
  }

  const document =
    opening === "server"
      ? await resolveSnapshot(remote.snapshot, userId)
      : blankTabletop(remote.name);
  writeSyncMemory(tabletopId, { userId, revision: remote.revision, dirty: false });
  return {
    ...base,
    loaded: { document, unsaved: true, storage: local.storage },
    revision: remote.revision,
    dirty: false,
    conflict: false,
  };
}
