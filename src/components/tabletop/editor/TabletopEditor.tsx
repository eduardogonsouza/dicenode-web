import {
  IconBox,
  IconDeviceTv,
  IconDice5,
  IconListNumbers,
  IconMap,
  IconMusic,
  IconStack2,
} from "@tabler/icons-react";
import {
  useCallback,
  useDeferredValue,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type SetStateAction,
} from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/Dialog";
import { parseDiceExpression, formatExpression, rollDice } from "@/utils/dice/dice";
import { activeScene, playerScene } from "@/utils/tabletop/model/document";
import {
  moveEntities,
  placeLibraryToken,
  placeObject,
  removeEntities,
} from "@/utils/tabletop/model/entities";
import { addCombatants, updateInitiative } from "@/utils/tabletop/model/initiative";
import { addLibraryItems, libraryEntries } from "@/utils/tabletop/model/library";
import {
  addScene,
  clearDoors,
  clearDrawings,
  coverFog,
  patchScene,
  patchSceneSection,
} from "@/utils/tabletop/model/operations";
import { deleteScene } from "@/utils/tabletop/model/scenes";
import { CommandPalette, type PaletteCommand } from "@/components/tabletop/shell/CommandPalette";
import { PanelDock, type DockEntry } from "@/components/tabletop/shell/PanelDock";
import { ZoomControls } from "@/components/tabletop/shell/ZoomControls";
import { AudioPanel } from "@/components/tabletop/shell/panels/AudioPanel";
import { DicePanel } from "@/components/tabletop/shell/panels/DicePanel";
import { InitiativePanel } from "@/components/tabletop/shell/panels/InitiativePanel";
import { InspectorPanel } from "@/components/tabletop/shell/panels/InspectorPanel";
import { SheetPeekPanel } from "@/components/tabletop/shell/panels/LinkedSheetPanel";
import { LayersPanel } from "@/components/tabletop/shell/panels/LayersPanel";
import { LibraryPanel } from "@/components/tabletop/shell/panels/LibraryPanel";
import { ScenePanel } from "@/components/tabletop/shell/panels/ScenePanel";
import { LiveConsole } from "@/components/live/LiveConsole";
import { ForgePanel } from "@/components/forge/ForgePanel";
import { IconForge } from "@/components/forge/IconForge";
import { PointerMarks } from "@/components/live/PointerMarks";
import { sceneWithPlayerMoves, usePlayerMovePreviews } from "@/hooks/live/usePlayerMovePreviews";
import { GUEST_SCOPE } from "@/utils/live/scopes";
import { playerTokenPatch } from "@/utils/live/projection";
import { useLiveBroadcaster } from "@/hooks/live/useLiveBroadcaster";
import { PlayerMonitor } from "@/components/tabletop/shell/PlayerMonitor";
import { SceneTabs, sceneNumber } from "@/components/tabletop/shell/SceneTabs";
import { ShortcutsDialog } from "@/components/tabletop/shell/ShortcutsDialog";
import {
  DEFAULT_TOOL_SETTINGS,
  ToolOptions,
  type SceneActions,
} from "@/components/tabletop/shell/ToolOptions";
import { TOOLS, ToolRail } from "@/components/tabletop/shell/ToolRail";
import { FocusDrawer, TokenDrawer } from "@/components/tabletop/shell/TokenDrawer";
import {
  drawerEntries,
  libraryDrawerEntries,
  type DrawerKind,
  type DrawerSource,
} from "@/utils/tabletop/shell/tokenDrawer";
import type { Crumb } from "@/components/Crumbs";
import { TopBar } from "@/components/tabletop/shell/TopBar";
import { Board } from "@/components/tabletop/stage/Board";
import { findEntity, sameRef } from "@/utils/tabletop/stage/gestures";
import { fitViewport, zoomAt } from "@/utils/tabletop/stage/viewport";
import { useTokenVariants } from "@/hooks/tabletop/useTokenVariants";
import { createPatchTokenCommand } from "@/utils/tabletop/model/commands";
import { createId } from "@/utils/id";
import { plural } from "@/utils/format";
import type { RollRequest, RollResult } from "@/types/dice";
import type {
  AccountLibrary,
  CloudControls,
  DockPanelId,
  EditorAction,
  EditorStore,
  LibraryDrop,
  LiveHost,
  MenuExtra,
  SaveStatus,
  ToolId,
  ToolSettings,
  Viewport,
} from "@/types/editor";
import type {
  EntityRef,
  ObjectLibraryItem,
  Point,
  ReversibleDocumentCommand,
  TabletopDocument,
  TokenEntity,
  TokenLibraryItem,
} from "@/types/tabletop";
import { useSoundtrack } from "@/utils/tabletop/editor/audio";
import {
  DocumentFileError,
  downloadDocument,
  readDocumentFile,
} from "@/utils/tabletop/editor/documentFiles";
import { isImageFile, readMapFile } from "@/utils/tabletop/editor/imageFiles";
import {
  chromeInsets,
  useCompactLayout,
  useDock,
  useWindowSize,
} from "@/utils/tabletop/editor/layout";
import { useEditorShortcuts } from "@/utils/tabletop/editor/shortcuts";
import { useEditorSnapshot } from "@/utils/tabletop/editor/store";
import styles from "@/styles/tabletop.module.scss";
import { toastUndo } from "@/components/Toaster";
import { useNewCreature } from "@/hooks/tabletop/useNewCreature";
import { useSheetLinks } from "@/hooks/tabletop/useLinkedSheets";
import { linkedCharacterIds } from "@/utils/tabletop/model/linkedVitals";

interface TabletopEditorProps {
  store: EditorStore;
  saveStatus: SaveStatus;
  trail: readonly Crumb[];
  createBlankDocument: () => TabletopDocument;
  cloud?: CloudControls;
  banner?: ReactNode;
  menuExtras?: MenuExtra[];
  account?: AccountLibrary;
  drawerSource?: DrawerSource;
  live: LiveHost;
}

type DocumentEdit = (document: TabletopDocument) => ReversibleDocumentCommand | null;

interface SheetPeek {
  characterId: string;
  selection: EntityRef[];
}

const MAX_ROLLS = 20;

const PANELS = {
  library: { label: "Biblioteca", icon: IconBox },
  scene: { label: "Cena", icon: IconMap },
  layers: { label: "Camadas", icon: IconStack2 },
  initiative: { label: "Ordem de ação", icon: IconListNumbers },
  dice: { label: "Dados", icon: IconDice5 },
  audio: { label: "Áudio", icon: IconMusic },
  monitor: { label: "Jogadores veem", icon: IconDeviceTv },
  forge: { label: "Forja", icon: IconForge },
} as const satisfies Record<DockPanelId, unknown>;

export function TabletopEditor({
  store,
  saveStatus,
  trail,
  createBlankDocument,
  cloud,
  banner,
  menuExtras = [],
  account,
  drawerSource,
  live,
}: TabletopEditorProps) {
  const { document, canUndo, canRedo } = useEditorSnapshot(store);
  const [tool, setTool] = useState<ToolId>("select");
  const [settings, setSettings] = useState<ToolSettings>(DEFAULT_TOOL_SETTINGS);
  const [selection, setSelection] = useState<EntityRef[]>([]);
  const [chosenViewport, setChosenViewport] = useState<Viewport | null>(null);
  const [rolls, setRolls] = useState<RollResult[]>([]);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [replacement, setReplacement] = useState<TabletopDocument | null>(null);
  const [removingSceneId, setRemovingSceneId] = useState<string | null>(null);
  const [revealing, setRevealing] = useState(false);
  const [sheetPeek, setSheetPeek] = useState<SheetPeek | null>(null);
  const [drawerKind, setDrawerKind] = useState<DrawerKind>("sheets");
  const [drawerQuery, setDrawerQuery] = useState("");
  const drawerSearch = useDeferredValue(drawerQuery);
  const importRef = useRef<HTMLInputElement>(null);
  const dock = useDock();
  const compact = useCompactLayout();
  const windowSize = useWindowSize();
  const home = useMemo(
    () => fitViewport(windowSize.width, windowSize.height, chromeInsets(compact, dock.anyOpen)),
    [windowSize.width, windowSize.height, compact, dock.anyOpen],
  );
  const viewport = chosenViewport ?? home;
  const scene = activeScene(document);
  const liveScene = playerScene(document);
  const selectedToken =
    selection.length === 1 && selection[0]?.kind === "token"
      ? scene.tokens.find((token) => token.id === selection[0]?.id)
      : undefined;
  const variants = useTokenVariants(selectedToken, account);
  const hasSelection = selection.some((ref) => findEntity(scene, ref));
  const peekedId =
    !hasSelection && sheetPeek?.selection === selection ? sheetPeek.characterId : null;
  const focused = hasSelection || peekedId !== null;
  const characterIds = useMemo(() => {
    const linked = linkedCharacterIds([...scene.tokens, ...liveScene.tokens]);
    return peekedId && !linked.includes(peekedId) ? [...linked, peekedId] : linked;
  }, [scene.tokens, liveScene.tokens, peekedId]);
  const links = useSheetLinks(characterIds, account?.campaignId ?? null);
  const playerMoves = usePlayerMovePreviews(store);
  const broadcast = useLiveBroadcaster({
    target: live.target,
    document,
    viewport,
    links,
    assetIdOf: live.assetIdOf,
    assetVersion: live.assetVersion,
    onMissingAssets: live.onMissingAssets,
    onMoveRequest: playerMoves.receive,
    onTokenPatch: (request, from, allowed) =>
      store.execute(playerTokenPatch(store.getSnapshot().document, request, from, allowed)),
  });
  const boardScene = useMemo(
    () =>
      broadcast.settings.ownTokensMovable && scene.id === liveScene.id
        ? sceneWithPlayerMoves(scene, playerMoves.previews)
        : scene,
    [broadcast.settings.ownTokensMovable, scene, liveScene.id, playerMoves.previews],
  );

  const newCreature = useNewCreature({
    campaignId: account?.campaignId ?? null,
    tabletopId: live.target.tabletopId,
    tabletopName: document.title,
    store,
    guest: live.target.scope === GUEST_SCOPE,
  });

  const removingScene = document.scenes.find((entry) => entry.id === removingSceneId);
  const objectImages = useMemo(
    () => new Map(document.objectLibrary.map((item) => [item.id, item.imageDataUrl])),
    [document.objectLibrary],
  );
  useSoundtrack(liveScene, document.audioLibrary);

  const changeViewport = useCallback(
    (update: SetStateAction<Viewport>) =>
      setChosenViewport((current) =>
        typeof update === "function" ? update(current ?? home) : update,
      ),
    [home],
  );

  const edit = useCallback(
    (build: DocumentEdit, undoNotice?: string) => {
      const command = build(store.getSnapshot().document);
      store.execute(command);
      if (command && undoNotice) {
        toastUndo(undoNotice, store.undo);
      }
    },
    [store],
  );

  const selectEntity = useCallback((ref: EntityRef, additive: boolean) => {
    setSelection((current) => {
      if (!additive) {
        return [ref];
      }
      return current.some((other) => sameRef(other, ref))
        ? current.filter((other) => !sameRef(other, ref))
        : [...current, ref];
    });
  }, []);

  const libraryItem = useCallback(
    async (drop: LibraryDrop): Promise<TokenLibraryItem | ObjectLibraryItem | null> => {
      const current = store.getSnapshot().document;
      const library = drop.kind === "token" ? current.tokenLibrary : current.objectLibrary;
      const found = library.find((entry) => entry.id === drop.id);
      if (!account || !drop.id.startsWith("account:") || (found && drop.kind !== "token")) {
        return found ?? null;
      }
      const copied = await account.materialize(drop.kind, drop.id);
      if (copied && !found) {
        const latest = store.getSnapshot().document;
        store.execute(
          drop.kind === "token"
            ? addLibraryItems(latest, [copied as TokenLibraryItem], [])
            : addLibraryItems(latest, [], [copied as ObjectLibraryItem]),
        );
      }
      return copied ?? found ?? null;
    },
    [store, account],
  );

  const placeFromLibrary = useCallback(
    (drop: LibraryDrop, point: Point) => {
      void libraryItem(drop)
        .then((item) => {
          if (!item) {
            return;
          }
          const current = store.getSnapshot().document;
          const target = activeScene(current);
          const id = createId(drop.kind);
          store.execute(
            drop.kind === "token"
              ? placeLibraryToken(
                  current,
                  target.id,
                  item as TokenLibraryItem,
                  point,
                  id,
                  account?.tokenInit(item as TokenLibraryItem),
                )
              : placeObject(current, target.id, item as ObjectLibraryItem, point, id),
          );
          setSelection([{ kind: drop.kind, id }]);
        })
        .catch(() => toast("Não deu para trazer esse item da conta. Tente de novo."));
    },
    [store, libraryItem, account],
  );

  const dropFiles = async (files: File[]) => {
    const image = files.find(isImageFile);
    if (!image) {
      toast("Solte uma imagem PNG, JPEG, WebP ou GIF para virar o mapa.");
      return;
    }
    try {
      const map = await readMapFile(image);
      edit((current) =>
        patchSceneSection(current, scene.id, "background", {
          imageDataUrl: map.imageDataUrl,
          imageName: map.name,
        }),
      );
      toast(`${map.name} virou o mapa desta cena. Ctrl+Z desfaz.`);
    } catch (error) {
      toast(error instanceof Error ? error.message : "Não deu para abrir a imagem.");
    }
  };

  const addToInitiative = (tokens: TokenEntity[]) => {
    edit((current) =>
      updateInitiative(current, (state) =>
        addCombatants(
          state,
          tokens.map((token) => ({ name: token.name, tokenId: token.id, color: token.color })),
        ),
      ),
    );
    dock.show("initiative");
  };

  const roll = (request: RollRequest) => {
    setRolls((current) => [rollDice(request), ...current].slice(0, MAX_ROLLS));
    dock.show("dice");
  };

  const closeFocus = () => {
    setSelection([]);
    setSheetPeek(null);
  };

  const showList = () => {
    closeFocus();
    setTool("token");
  };

  const openSheet = (characterId: string) => {
    const cleared: EntityRef[] = [];
    setSelection(cleared);
    setSheetPeek({ characterId, selection: cleared });
  };

  const creatureLinks = account && {
    creatures: account.creatures,
    campaignId: account.campaignId,
    onRoll: roll,
  };

  const replaceDocument = (next: TabletopDocument) => {
    store.replace(next);
    setSelection([]);
    setChosenViewport(null);
  };

  const importFile = async (file: File | undefined) => {
    if (!file) {
      return;
    }
    try {
      setReplacement(await readDocumentFile(file));
    } catch (error) {
      toast(error instanceof DocumentFileError ? error.message : "Não deu para ler o arquivo.");
    }
  };

  const runAction = (action: EditorAction) => {
    switch (action.type) {
      case "tool":
        setTool(action.tool);
        return;
      case "tokenPose": {
        const image = variants.images[action.index];
        if (selectedToken && image && image !== selectedToken.imageDataUrl) {
          edit((current) =>
            createPatchTokenCommand(current, scene.id, selectedToken.id, {
              imageDataUrl: image,
              variants: variants.images,
            }),
          );
        }
        return;
      }
      case "undo":
        store.undo();
        return;
      case "redo":
        store.redo();
        return;
      case "escape":
        setSelection([]);
        setTool((current) => (current === "token" ? "select" : current));
        return;
      case "zoom":
        changeViewport((current) => zoomAt(current, current, action.factor));
        return;
      case "resetView":
        setChosenViewport(null);
        return;
      case "palette":
        setPaletteOpen(true);
        return;
      case "help":
        setHelpOpen(true);
        return;
      case "selectAll":
        setSelection([
          ...scene.tokens.map((token) => ({ kind: "token" as const, id: token.id })),
          ...scene.objects.map((object) => ({ kind: "object" as const, id: object.id })),
        ]);
        return;
      case "delete":
        if (selection.length > 0) {
          edit(
            (current) => removeEntities(current, scene.id, selection),
            selection.length === 1 ? "Apagado da cena." : `${selection.length} itens apagados.`,
          );
          setSelection([]);
        }
        return;
      case "nudge": {
        const step = scene.grid.size;
        const moves = selection.flatMap((ref) => {
          const entity = findEntity(scene, ref);
          return entity && !entity.locked
            ? [{ ...ref, x: entity.x + action.dx * step, y: entity.y + action.dy * step }]
            : [];
        });
        if (moves.length > 0) {
          edit((current) => moveEntities(current, scene.id, moves));
        }
        return;
      }
    }
  };
  useEditorShortcuts(runAction);

  const selectScene = (sceneId: string) => {
    store.navigate((current) => ({
      ...current,
      activeSceneId: sceneId,
      playerSceneId: current.playerSceneId ?? current.activeSceneId,
    }));
    setSelection([]);
  };

  const createScene = () => {
    edit((current) => addScene(current).command);
    setSelection([]);
  };

  const renameScene = (sceneId: string, name: string) =>
    edit((current) => patchScene(current, sceneId, () => ({ name })));

  const removeScene = (sceneId: string) =>
    edit((current) => deleteScene(current, sceneId), "Cena apagada.");

  const requestSceneRemoval = (sceneId: string) =>
    sceneId === liveScene.id ? setRemovingSceneId(sceneId) : removeScene(sceneId);

  const goLive = () =>
    store.navigate((current) => ({ ...current, playerSceneId: current.activeSceneId }));

  const applyFog = (hidden: boolean) => edit((current) => coverFog(current, scene.id, hidden));

  const sceneActions: SceneActions = {
    coverFog: (hidden) =>
      !hidden && scene.id === liveScene.id ? setRevealing(true) : applyFog(hidden),
    clearDrawings: () => edit((current) => clearDrawings(current, scene.id)),
    clearDoors: () => edit((current) => clearDoors(current, scene.id)),
  };

  const menu = {
    onPalette: () => setPaletteOpen(true),
    onHelp: () => setHelpOpen(true),
    onExport: () => downloadDocument(store.getSnapshot().document),
    onImport: () => importRef.current?.click(),
    onNewTable: () => setReplacement(createBlankDocument()),
    extras: menuExtras,
  };

  const drawerList = () =>
    drawerSource
      ? drawerEntries(drawerKind, drawerSource, drawerSearch)
      : libraryDrawerEntries(
          libraryEntries(document, "token", account?.entries ?? []),
          drawerSearch,
        );
  const forgeTabletopId = live.target.tabletopId;
  const dockIds = (Object.keys(PANELS) as DockPanelId[]).filter(
    (panel) => panel !== "forge" || forgeTabletopId !== null,
  );

  const commands: PaletteCommand[] = [
    ...TOOLS.map((entry) => ({
      id: `tool-${entry.id}`,
      group: "Ferramenta",
      label: `${entry.label} (${entry.shortcut})`,
      run: () => setTool(entry.id),
    })),
    ...dockIds.map((panel) => ({
      id: `panel-${panel}`,
      group: "Painel",
      label: dock.isOpen(panel) ? `Fechar ${PANELS[panel].label}` : `Abrir ${PANELS[panel].label}`,
      run: () => dock.toggle(panel),
    })),
    ...document.scenes.map((entry, index) => ({
      id: `scene-${entry.id}`,
      group: "Cena",
      label: `Ir para ${String(index + 1).padStart(2, "0")} ${entry.name}`,
      run: () => selectScene(entry.id),
    })),
    { id: "scene-new", group: "Cena", label: "Nova cena", run: createScene },
    { id: "live", group: "Cena", label: "Pôr esta cena no ar", run: goLive },
    { id: "undo", group: "Mesa", label: "Desfazer", run: () => store.undo() },
    { id: "redo", group: "Mesa", label: "Refazer", run: () => store.redo() },
    { id: "view", group: "Mesa", label: "Enquadrar o mapa", run: () => setChosenViewport(null) },
    { id: "export", group: "Mesa", label: "Exportar em JSON", run: menu.onExport },
    { id: "import", group: "Mesa", label: "Importar JSON", run: menu.onImport },
    { id: "help", group: "Mesa", label: "Atalhos", run: menu.onHelp },
  ];

  const diceCommands = (query: string): PaletteCommand[] => {
    const expression = parseDiceExpression(query);
    return expression
      ? [
          {
            id: "roll",
            group: "Dados",
            label: `Rolar ${formatExpression(expression)}`,
            run: () => roll({ ...expression, mode: "sum", label: formatExpression(expression) }),
          },
        ]
      : [];
  };

  const panels: DockEntry[] = [
    {
      id: "library",
      ...PANELS.library,
      content: (
        <LibraryPanel
          document={document}
          edit={edit}
          account={account?.entries}
          onPlace={(drop) => placeFromLibrary(drop, viewport)}
        />
      ),
    },
    {
      id: "scene",
      ...PANELS.scene,
      content: (
        <ScenePanel
          document={document}
          scene={scene}
          edit={edit}
          onDelete={() => requestSceneRemoval(scene.id)}
        />
      ),
    },
    {
      id: "layers",
      ...PANELS.layers,
      content: (
        <LayersPanel scene={scene} selection={selection} edit={edit} onSelect={setSelection} />
      ),
    },
    {
      id: "initiative",
      ...PANELS.initiative,
      content: <InitiativePanel initiative={document.initiative} edit={edit} />,
    },
    { id: "dice", ...PANELS.dice, content: <DicePanel rolls={rolls} onRoll={roll} /> },
    {
      id: "audio",
      ...PANELS.audio,
      content: (
        <AudioPanel
          scene={scene}
          liveScene={liveScene}
          library={document.audioLibrary}
          edit={edit}
        />
      ),
    },
    {
      id: "monitor",
      ...PANELS.monitor,
      content: (
        <>
          <PlayerMonitor
            scene={liveScene}
            number={sceneNumber(document.scenes, liveScene.id)}
            objectImages={objectImages}
            overlay={<PointerMarks pointers={broadcast.pointers} />}
          />
          <LiveConsole
            status={broadcast.status}
            players={broadcast.players}
            settings={broadcast.settings}
            playersPath={live.playersPath}
            remote={live.target.tabletopId !== null}
            owners={live.owners}
            onSettings={broadcast.updateSettings}
          />
        </>
      ),
    },
    ...(forgeTabletopId !== null
      ? [
          {
            id: "forge" as const,
            ...PANELS.forge,
            content: (
              <ForgePanel
                tabletopId={forgeTabletopId}
                campaignId={account?.campaignId ?? null}
                onChanged={broadcast.announceForge}
              />
            ),
          },
        ]
      : []),
  ];

  return (
    <div className={styles.shell} data-blocked={banner ? "" : undefined}>
      <TopBar
        title={document.title}
        trail={trail}
        saveStatus={saveStatus}
        cloud={cloud}
        canUndo={canUndo}
        canRedo={canRedo}
        activeIsLive={scene.id === liveScene.id}
        onUndo={store.undo}
        onRedo={store.redo}
        onGoLive={goLive}
        menu={menu}
      />
      <ToolRail tool={tool} onToolChange={setTool} />
      {focused ? (
        <FocusDrawer onBack={showList} onClose={closeFocus}>
          {peekedId ? (
            <SheetPeekPanel characterId={peekedId} links={links} />
          ) : (
            <InspectorPanel
              scene={scene}
              selection={selection}
              edit={edit}
              onSelect={setSelection}
              onAddToInitiative={addToInitiative}
              owners={live.owners}
              links={links}
              creatureLinks={creatureLinks}
              variants={variants}
            />
          )}
        </FocusDrawer>
      ) : (
        <TokenDrawer
          open={tool === "token"}
          entries={tool === "token" ? drawerList() : []}
          kind={drawerKind}
          onKindChange={setDrawerKind}
          counts={{
            sheets: drawerSource?.sheets.length ?? 0,
            creatures: drawerSource?.creatures.length ?? 0,
          }}
          query={drawerQuery}
          onQueryChange={setDrawerQuery}
          onPlace={(drop) => placeFromLibrary(drop, viewport)}
          onOpenSheet={openSheet}
          onClose={() => setTool("select")}
          guest={!drawerSource}
        />
      )}
      <ZoomControls zoom={viewport.zoom} onAction={runAction} />
      <main className={styles.shellStage}>
        {banner}
        <SceneTabs
          scenes={document.scenes}
          activeSceneId={scene.id}
          liveSceneId={liveScene.id}
          onSelect={selectScene}
          onAdd={createScene}
          onRename={renameScene}
          onDelete={requestSceneRemoval}
        >
          <Board
            scene={scene}
            displayScene={boardScene}
            live={scene.id === liveScene.id}
            tool={tool}
            settings={settings}
            viewport={viewport}
            selection={selection}
            objectImages={objectImages}
            onViewportChange={changeViewport}
            onSelect={setSelection}
            onSelectEntity={selectEntity}
            onEdit={edit}
            onDropFiles={(files) => void dropFiles(files)}
            onDropLibrary={placeFromLibrary}
            onGoLive={goLive}
            onPreview={broadcast.preview}
            tokenInit={newCreature?.tokenInit}
            onTokenPlaced={newCreature?.onTokenPlaced}
            options={
              <ToolOptions
                tool={tool}
                settings={settings}
                onChange={(patch) => setSettings((current) => ({ ...current, ...patch }))}
                actions={sceneActions}
              />
            }
          />
        </SceneTabs>
      </main>
      <PanelDock entries={panels} isOpen={dock.isOpen} onToggle={dock.toggle} />
      <input
        ref={importRef}
        type="file"
        accept="application/json,.json"
        className={styles.shellHiddenInput}
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          void importFile(event.currentTarget.files?.[0]);
          event.currentTarget.value = "";
        }}
      />
      <CommandPalette
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
        commands={commands}
        extra={diceCommands}
      />
      <ShortcutsDialog open={helpOpen} onOpenChange={setHelpOpen} />
      <ConfirmDialog
        open={revealing}
        onOpenChange={setRevealing}
        title="Limpar a névoa da cena no ar?"
        description="Os jogadores veem o mapa inteiro na hora. Ctrl+Z devolve a névoa, mas o que eles já viram não volta."
        confirmLabel="Limpar a névoa"
        onConfirm={() => {
          applyFog(false);
          setRevealing(false);
        }}
      />
      <ConfirmDialog
        open={removingScene !== undefined}
        onOpenChange={(open) => {
          if (!open) {
            setRemovingSceneId(null);
          }
        }}
        title={`Apagar ${removingScene?.name ?? "a cena"}?`}
        description="Esta cena está no ar. Os jogadores passam a ver outra cena assim que ela sumir. Ctrl+Z desfaz."
        confirmLabel="Apagar a cena"
        onConfirm={() => {
          if (removingSceneId) {
            removeScene(removingSceneId);
          }
          setRemovingSceneId(null);
        }}
      />
      <ConfirmDialog
        open={replacement !== null}
        onOpenChange={(open) => {
          if (!open) {
            setReplacement(null);
          }
        }}
        title="Trocar a mesa inteira?"
        description={
          replacement &&
          `A mesa atual, com ${plural(document.scenes.length, "cena", "cenas")}, dá lugar a “${replacement.title}”, com ${plural(replacement.scenes.length, "cena", "cenas")}. Isso não se desfaz: exporte antes se quiser guardar a atual.`
        }
        confirmLabel="Trocar a mesa"
        onConfirm={() => {
          if (replacement) {
            replaceDocument(replacement);
          }
          setReplacement(null);
        }}
      />
    </div>
  );
}
