import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { toast } from "sonner";
import type { ChangeOrigin } from "@/types/editor";
import { usePeerSession } from "@/hooks/live/usePeerSession";
import { createPeerSession, type PeerCloud } from "@/utils/live/peerSession";
import { Link, isRouteErrorResponse, useLoaderData, useRouteError } from "react-router";
import { AuthSheet } from "@/components/AuthSheet";
import forms from "@/styles/auth.module.scss";
import { useCampaigns, useMembers } from "@/hooks/campaigns/queries";
import { useCampaignCharacters } from "@/hooks/characters/queries";
import { tokenAssetOf } from "@/utils/characters/schema";
import { useTabletopSession } from "@/utils/tabletop/editor/session";
import { TabletopEditor } from "@/components/TabletopEditor";
import { ApiError } from "@/api/http";
import { useLeaveWarning } from "@/hooks/browser";
import { describeError } from "@/api/describeError";
import type { LoadedCloudTabletop } from "@/types/cloud";
import { useDrawerSource } from "@/hooks/campaigns/useDrawerSource";
import { useAccountLibrary } from "@/utils/cloud/accountLibrary";
import {
  getCloudTabletop,
  getSnapshot,
  getTabletopVersion,
  keepTabletopVersion,
  putSnapshot,
} from "@/api/cloud";
import { RestoreBlockedError } from "@/utils/cloud/versions";
import { VersionsSheet } from "./components/VersionsSheet";
import { bindAssetLinks, linkedAssetId, onAssetForgotten } from "@/utils/cloud/assetLinks";
import {
  forgetDeadAssetLinks,
  imageOfAsset,
  knownAssetId,
  MissingAssetsError,
  prepareSnapshot,
  resolveAssetRefs,
  resolveSnapshot,
  setImageQueue,
  uploadImageData,
  withAssetRefs,
} from "@/utils/cloud/assets";
import { createImageQueue } from "@/utils/cloud/imageQueue";
import { collectImages, imageKey } from "@/utils/tabletop/editor/images";
import { activeScene, playerScene } from "@/utils/tabletop/model/document";
import type { TabletopDocument, TabletopScene } from "@/types/tabletop";
import { writeSyncMemory } from "@/utils/cloud/memory";
import { cloudScope } from "@/utils/live/scopes";
import { rememberPlace } from "@/utils/shell/recentPlaces";
import { blankTabletop, loadCloudTabletop } from "@/utils/cloud/opening";
import { createCloudSync } from "@/utils/cloud/sync";
import { publishCover } from "@/utils/cloud/publishCover";
import { textButtonClass } from "@/components/TextButton";
import { IconCloudDownload, IconCloudUpload } from "@tabler/icons-react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/Button";
import { FormMessage } from "@/components/FormMessage";
import styles from "@/styles/pages.module.scss";

interface ConflictBannerProps {
  onTakeCloud: () => Promise<void>;
  onKeepMine: () => Promise<void>;
}

type Choice = "cloud" | "mine";

function ConflictBanner({ onTakeCloud, onKeepMine }: ConflictBannerProps) {
  const choice = useMutation({
    mutationFn: (picked: Choice) => (picked === "cloud" ? onTakeCloud() : onKeepMine()),
  });
  const busy = choice.isPending || choice.isSuccess ? choice.variables : null;
  const error = choice.isError ? describeError(choice.error) : null;

  return (
    <section
      className={`${styles.cloudBanner} max-md:inset-x-(--edge) max-md:w-auto max-md:translate-none`}
      role="alert"
      aria-label="Conflito na mesa"
    >
      <div className={styles.cloudBannerText}>
        <h2>Esta mesa mudou em outra sessão</h2>
        <p>
          Outra aba ou outro computador salvou na nuvem depois da última vez que esta mesa subiu.
          Escolha qual versão continua. A outra fica em Mesa › Versões anteriores.
        </p>
        {error && <FormMessage tone="error">{error}</FormMessage>}
      </div>
      <div className={styles.cloudBannerActions}>
        <Button tone="secondary" disabled={busy !== null} onClick={() => choice.mutate("cloud")}>
          <IconCloudDownload aria-hidden="true" />
          {busy === "cloud" ? "Abrindo…" : "Abrir a da nuvem"}
        </Button>
        <Button tone="primary" disabled={busy !== null} onClick={() => choice.mutate("mine")}>
          <IconCloudUpload aria-hidden="true" />
          {busy === "mine" ? "Enviando…" : "Manter a minha"}
        </Button>
      </div>
    </section>
  );
}

export { loadCloudTabletop };

function sceneHasImageKey(
  document: TabletopDocument,
  scene: TabletopScene,
  targetKey: string,
  keyCache: ReadonlyMap<string, string>,
): boolean {
  for (const image of collectImages(scene)) {
    if (keyCache.get(image) === targetKey) {
      return true;
    }
  }
  if (scene.objects.length > 0 && document.objectLibrary.length > 0) {
    const libraryById = new Map(document.objectLibrary.map((item) => [item.id, item.imageDataUrl]));
    for (const object of scene.objects) {
      const image = libraryById.get(object.libraryId);
      if (image && keyCache.get(image) === targetKey) {
        return true;
      }
    }
  }
  return false;
}

function rankImageKey(
  document: TabletopDocument,
  key: string,
  keyCache: ReadonlyMap<string, string>,
): number {
  const live = playerScene(document);
  if (sceneHasImageKey(document, live, key, keyCache)) {
    return 0;
  }
  const active = activeScene(document);
  if (active.id !== live.id && sceneHasImageKey(document, active, key, keyCache)) {
    return 1;
  }
  return 2;
}

function createImageTracker(initial: TabletopDocument, onUploaded: () => void, leading: boolean) {
  let latest = initial;
  let keyByImage = new Map<string, string>();
  const queue = createImageQueue({
    upload: uploadImageData,
    rank: (key) => rankImageKey(latest, key, keyByImage),
    onUploaded,
  });
  queue.setActive(leading);
  const enqueue = async (document: TabletopDocument) => {
    latest = document;
    const known = keyByImage;
    const entries = await Promise.all(
      collectImages(document).map(async (image) => ({
        image,
        key: known.get(image) ?? (await imageKey(image)),
      })),
    );
    if (latest !== document) {
      return;
    }
    keyByImage = new Map(entries.map(({ image, key }) => [image, key]));
    queue.enqueue(entries.filter(({ key }) => !linkedAssetId(key)));
  };
  return { queue, enqueue };
}

function CloudEditor({ data }: { data: LoadedCloudTabletop }) {
  useMemo(() => bindAssetLinks(data.userId), [data.userId]);
  const [assetVersion, setAssetVersion] = useState(0);
  const [peers] = useState(() =>
    createPeerSession({
      toRemote: withAssetRefs,
      fromRemote: (value) => resolveAssetRefs(value, data.tabletopId),
    }),
  );
  const [images] = useState(() =>
    createImageTracker(
      data.loaded.document,
      () => setAssetVersion((version) => version + 1),
      peers.isLeading(),
    ),
  );
  const imageQueue = images.queue;
  const enqueueDocument = images.enqueue;
  const [sync] = useState(() =>
    createCloudSync({
      revision: data.revision,
      dirty: data.dirty,
      conflict: data.conflict,
      document: data.loaded.document,
      send: async (revision, document, keepVersion) => {
        const seen = peers.seenNow();
        const snapshot = await prepareSnapshot(document);
        const saved = await putSnapshot(data.tabletopId, revision, snapshot, keepVersion);
        peers.announceSaved(saved.revision, seen);
        void publishCover(data.tabletopId, document);
        return saved.revision;
      },
      resolveConflict: async () => {
        const remote = await getCloudTabletop(data.tabletopId);
        return (await peers.waitForSaved(remote.revision)) ? remote.revision : null;
      },
      persist: (state) => writeSyncMemory(data.tabletopId, { userId: data.userId, ...state }),
    }),
  );
  const { store, saveStatus } = useTabletopSession(
    cloudScope(data.tabletopId),
    data.loaded,
    (before, after, _command, origin) => {
      sync.markDirty(after);
      peers.local(before, after, origin);
      void enqueueDocument(after);
    },
  );
  const replaceWithCloud = useCallback(
    async (origin: ChangeOrigin) => {
      const remote = await getSnapshot(data.tabletopId);
      const document =
        remote.snapshot != null
          ? await resolveSnapshot(remote.snapshot, data.tabletopId)
          : blankTabletop(remote.name);
      store.replace(document, origin);
      sync.settle({ revision: remote.revision, dirty: false });
    },
    [data.tabletopId, store, sync],
  );
  const keepThisCopy = useCallback(
    async () =>
      keepTabletopVersion(data.tabletopId, await prepareSnapshot(store.getSnapshot().document)),
    [data.tabletopId, store],
  );
  const peerCloud = useMemo<PeerCloud>(
    () => ({
      sync: sync.sync,
      getRevision: sync.getRevision,
      getStatus: sync.getStatus,
      adopt: sync.adopt,
      setLeading: (next) => {
        sync.setLeading(next);
        imageQueue.setActive(next);
      },
      pull: async (keepMine) => {
        if (keepMine) {
          await keepThisCopy();
          toast("As mudanças desta sessão que a outra não tinha ficaram em Versões anteriores.");
        }
        await replaceWithCloud("peer");
      },
    }),
    [sync, imageQueue, keepThisCopy, replaceWithCloud],
  );
  const leading = usePeerSession(
    peers,
    store,
    cloudScope(data.tabletopId),
    data.tabletopId,
    peerCloud,
  );
  const status = useSyncExternalStore(sync.subscribe, sync.getStatus);
  const pendingImages = useSyncExternalStore(imageQueue.subscribe, imageQueue.pending);
  const [versionsOpen, setVersionsOpen] = useState(false);
  const members = useMembers(data.campaignId ?? "");
  const characters = useCampaignCharacters(data.campaignId);
  const live = useMemo(
    () => ({
      target: { scope: cloudScope(data.tabletopId), tabletopId: data.tabletopId },
      playersPath: `/mesa/${data.tabletopId}/jogadores`,
      owners: (members.data ?? []).map((member) => ({
        id: member.userId,
        name: member.displayName ?? "Membro sem nome",
        avatarUrl: member.avatarUrl,
        sheets: (characters.data ?? [])
          .filter((character) => character.ownerId === member.userId)
          .map((character) => {
            const assetId = tokenAssetOf(character);
            return {
              id: character.id,
              name: character.name,
              ...(assetId ? { loadImage: () => imageOfAsset(assetId) } : {}),
            };
          }),
      })),
      assetIdOf: knownAssetId,
      assetVersion,
      pendingImages,
      leading,
    }),
    [data.tabletopId, members.data, characters.data, assetVersion, pendingImages, leading],
  );
  const account = useAccountLibrary(true, data.campaignId);
  const drawerSource = useDrawerSource(data.campaignId, account);
  useLeaveWarning(leading && status !== "synced");
  const campaigns = useCampaigns();
  const campaign = campaigns.data?.find((entry) => entry.id === data.campaignId);
  const trail = campaign
    ? [
        { label: "Campanhas", to: "/campanhas" },
        { label: campaign.name, to: `/campanhas/${campaign.id}` },
        { label: data.name },
      ]
    : [{ label: data.name }];

  useEffect(() => {
    imageQueue.setActive(leading);
  }, [imageQueue, leading]);

  useEffect(() => {
    setImageQueue(imageQueue);
    void enqueueDocument(store.getSnapshot().document);
    const stopForgotten = onAssetForgotten(() => {
      void enqueueDocument(store.getSnapshot().document);
    });
    void forgetDeadAssetLinks(store.getSnapshot().document, data.tabletopId).catch(() => undefined);
    if (data.loaded.converted && !data.conflict) {
      sync.settle({ revision: sync.getRevision(), dirty: data.dirty }, true);
    }
    const flush = () => void sync.sync();
    const handleOnline = () => {
      imageQueue.retryNow();
      flush();
    };
    const flushWhenHidden = () => {
      if (document.visibilityState === "hidden") {
        flush();
      }
    };
    document.addEventListener("visibilitychange", flushWhenHidden);
    window.addEventListener("online", handleOnline);
    return () => {
      stopForgotten();
      document.removeEventListener("visibilitychange", flushWhenHidden);
      window.removeEventListener("online", handleOnline);
      flush();
      sync.stop();
      setImageQueue(null);
      imageQueue.stop();
    };
  }, [
    sync,
    imageQueue,
    enqueueDocument,
    store,
    data.tabletopId,
    data.loaded.converted,
    data.conflict,
    data.dirty,
  ]);

  const takeCloud = async () => {
    await keepThisCopy();
    await replaceWithCloud("local");
  };

  const restoreVersion = async (versionId: string) => {
    await sync.sync();
    const status = sync.getStatus();
    if (status === "conflict") {
      throw new RestoreBlockedError("Resolva o aviso de conflito antes de restaurar uma versão.");
    }
    if (status !== "synced") {
      throw new RestoreBlockedError(
        "A mesa tem mudanças que ainda não subiram. Espere aparecer “salva na nuvem” e tente de novo.",
      );
    }
    const version = await getTabletopVersion(data.tabletopId, versionId);
    store.replace(await resolveSnapshot(version.snapshot, data.tabletopId));
    sync.settle({ revision: sync.getRevision(), dirty: true }, true);
  };

  const keepMine = async () => {
    const remote = await getCloudTabletop(data.tabletopId);
    sync.settle({ revision: remote.revision, dirty: true }, true);
  };

  return (
    <>
      <TabletopEditor
        store={store}
        saveStatus={saveStatus}
        trail={trail}
        createBlankDocument={() => blankTabletop(data.name)}
        cloud={{ status, pendingImages, onSyncNow: () => void sync.sync() }}
        banner={
          status === "conflict" && <ConflictBanner onTakeCloud={takeCloud} onKeepMine={keepMine} />
        }
        account={account}
        drawerSource={data.campaignId ? drawerSource : undefined}
        menuExtras={[{ label: "Versões anteriores…", run: () => setVersionsOpen(true) }]}
        live={live}
      />
      <VersionsSheet
        tabletopId={data.tabletopId}
        open={versionsOpen}
        onOpenChange={setVersionsOpen}
        onRestore={restoreVersion}
      />
    </>
  );
}

export function CloudTabletopPage() {
  const data = useLoaderData<typeof loadCloudTabletop>();
  useEffect(() => {
    rememberPlace("mesa", { userId: data.userId, to: `/mesa/${data.tabletopId}`, name: data.name });
  }, [data.userId, data.tabletopId, data.name]);
  return <CloudEditor key={data.tabletopId} data={data} />;
}

function errorText(error: unknown) {
  if (error instanceof MissingAssetsError) {
    return `${error.message} Tente abrir de novo daqui a pouco.`;
  }
  if (error instanceof ApiError && error.status === 0) {
    return "Sem conexão com o servidor, e este navegador ainda não tem uma cópia desta mesa.";
  }
  if (isRouteErrorResponse(error)) {
    return "Esta mesa não abriu.";
  }
  return describeError(error, {
    not_found: "Esta mesa não existe, foi para a lixeira ou pertence a outro mestre.",
  });
}

export function CloudTabletopError() {
  const error = useRouteError();
  return (
    <AuthSheet title="A mesa não abriu">
      <div className={forms.formsForm}>
        <p className={forms.formsText}>{errorText(error)}</p>
        <Link to="/campanhas" className={textButtonClass()}>
          Voltar às campanhas
        </Link>
      </div>
    </AuthSheet>
  );
}
