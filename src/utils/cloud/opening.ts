import { redirect, type LoaderFunctionArgs } from "react-router";
import { readLocalTabletop } from "@/utils/tabletop/editor/session";
import { normalizeTabletopDocument, needsMigration } from "@/utils/tabletop/model/schema";
import { createId } from "@/utils/id";
import { ApiError } from "@/api/http";
import { getSession } from "@/utils/session/store";
import type { LoadedCloudTabletop } from "@/types/cloud";
import type { TabletopDocument } from "@/types/tabletop";
import { SCENE_PARAM } from "@/utils/campaigns/scope";
import { getSnapshot } from "@/api/cloud";
import { bindAssetLinks } from "@/utils/cloud/assetLinks";
import { resolveSnapshot } from "@/utils/cloud/assets";
import { readSyncMemory, writeSyncMemory } from "@/utils/cloud/memory";
import { decideOpening } from "@/utils/cloud/sync";
import { DEFAULT_SYSTEM, SURVIVAL_SYSTEM } from "@/utils/systems/systems";
import { DANGER_CLOCK } from "@/utils/systems/survival/rules";
import { listCampaigns } from "@/api/campaigns";
import { cloudScope } from "@/utils/live/scopes";

export function blankTabletop(title: string, system: string = DEFAULT_SYSTEM) {
  const sceneId = createId("scene");
  return normalizeTabletopDocument({
    title,
    scenes: [{ id: sceneId, name: "Cena 1" }],
    playerSceneId: sceneId,
    shownToPlayers: false,
    clocks: system === SURVIVAL_SYSTEM ? [DANGER_CLOCK] : [],
  });
}

export async function systemOfCampaign(campaignId: string | null): Promise<string> {
  if (!campaignId) return DEFAULT_SYSTEM;
  const campaigns = await listCampaigns().catch(() => []);
  return campaigns.find(({ id }) => id === campaignId)?.system ?? DEFAULT_SYSTEM;
}

function atScene(document: TabletopDocument, sceneId: string | null): TabletopDocument {
  if (!document.scenes.some(({ id }) => id === sceneId)) return document;
  return {
    ...document,
    activeSceneId: sceneId ?? document.activeSceneId,
    playerSceneId: document.playerSceneId ?? document.activeSceneId,
  };
}

export async function loadCloudTabletop(args: LoaderFunctionArgs): Promise<LoadedCloudTabletop> {
  const data = await openCloudTabletop(args);
  const sceneId = new URL(args.request.url).searchParams.get(SCENE_PARAM);
  const { loaded } = data;
  return { ...data, loaded: { ...loaded, document: atScene(loaded.document, sceneId) } };
}

async function openCloudTabletop({ params }: LoaderFunctionArgs): Promise<LoadedCloudTabletop> {
  const session = getSession();
  if (!session) {
    throw redirect("/");
  }
  const tabletopId = params.tabletopId ?? "";
  const userId = session.profile.id;
  bindAssetLinks(userId);
  const local = await readLocalTabletop(cloudScope(tabletopId));
  const memory = readSyncMemory(tabletopId);
  const mine = local.document && memory?.userId === userId ? memory : null;
  const kept = (document: NonNullable<typeof local.document>) => ({
    document,
    unsaved: local.unsaved,
    storage: local.storage,
    converted: local.converted,
  });

  let remote;
  try {
    remote = await getSnapshot(tabletopId);
  } catch (error) {
    const unreachable = error instanceof ApiError && (error.status === 0 || error.status >= 500);
    if (unreachable && local.document && mine) {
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
      ? await resolveSnapshot(remote.snapshot, tabletopId)
      : blankTabletop(remote.name, await systemOfCampaign(remote.campaignId));
  writeSyncMemory(tabletopId, { userId, revision: remote.revision, dirty: false });
  return {
    ...base,
    loaded: {
      document,
      unsaved: true,
      storage: local.storage,
      converted: opening === "server" && needsMigration(remote.snapshot),
    },
    revision: remote.revision,
    dirty: false,
    conflict: false,
  };
}
