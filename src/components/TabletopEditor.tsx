import { useTokenImages, useArchiveMirror } from "@/hooks/tabletop/useTokenVariants";
import { TokenVariantsSection } from "@/components/TokenVariants";
import { chooseVariant, nextVariantId, tokenImageData } from "@/utils/tabletop/model/tokenVariants";
import {
  useCallback,
  useDeferredValue,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type SetStateAction,
} from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/Dialog";
import { toastUndo } from "@/components/Toaster";
import { formatExpression, parseTypedDice } from "@/utils/dice/dice";
import { activeScene, isEmptyScene, playerScene } from "@/utils/tabletop/model/document";
import { withGroups } from "@/utils/tabletop/model/groups";
import { TokenQuickCard, type TokenTab } from "@/components/TokenQuickCard";
import {
  rotateEntities,
  setEntityFlags,
  shiftEntities,
  toggleTokenLabels,
  type CopiedEntity,
} from "@/utils/tabletop/model/entities";
import {
  addCombatants,
  combatantsLeftOut,
  updateInitiative,
  withTokenNames,
} from "@/utils/tabletop/model/initiative";
import { MAX_INITIATIVE_COMBATANTS } from "@/utils/tabletop/model/limits";
import { libraryEntries } from "@/utils/tabletop/model/library";
import {
  addScene,
  clearDoors,
  clearDrawings,
  clearTemplates,
  coverFog,
  patchScene,
  patchTemplate,
  placeToken,
  setTableOptions,
  withSpentTrigger,
} from "@/utils/tabletop/model/operations";
import { airState } from "@/utils/live/airState";
import { deleteScene, sceneNumber } from "@/utils/tabletop/model/scenes";
import { recolorDrawing, removePlayerDrawings } from "@/utils/tabletop/model/drawings";
import { ClocksPanel } from "@/components/ClocksPanel";
import { SelectionActions } from "@/components/SelectionActions";
import { TableSettings } from "@/components/TableSettings";
import { polylinePoints } from "@/utils/tabletop/stage/shapes";
import { CommandPalette, type PaletteCommand } from "@/components/CommandPalette";
import { AirControl } from "@/components/AirControl";
import { PANELS, PanelDock, type DockEntry } from "@/components/PanelDock";
import { ZoomControls } from "@/components/ZoomControls";
import { AudioPanel } from "@/components/AudioPanel";
import { DamageDialog, type DamageStart } from "@/components/DamageDialog";
import { DicePanel } from "@/components/DicePanel";
import { damageTypeIn } from "@/utils/tabletop/model/targetDamage";
import { InitiativePanel } from "@/components/InitiativePanel";
import { InspectorPanel } from "@/components/InspectorPanel";
import { SheetPeekPanel } from "@/components/LinkedSheetPanel";
import { LayersPanel } from "@/components/LayersPanel";
import { LibraryPanel } from "@/components/LibraryPanel";
import { ScenePanel } from "@/components/ScenePanel";
import { LiveConsole } from "@/components/LiveConsole";
import { ForgePanel } from "@/screens/Forge/components/ForgePanel";
import { PointerMarks } from "@/components/PointerMarks";
import { sceneWithPlayerMoves, usePlayerMovePreviews } from "@/hooks/live/usePlayerMovePreviews";
import { GUEST_SCOPE } from "@/utils/live/scopes";
import {
  acceptPlayerStroke,
  liveObjectImages,
  playerTokenPatch,
  playerView,
} from "@/utils/live/projection";
import { collectImages, imageKey } from "@/utils/tabletop/editor/images";
import { useLiveBroadcaster } from "@/hooks/live/useLiveBroadcaster";
import { PlayerMonitor } from "@/components/PlayerMonitor";
import { SceneMenu } from "@/components/SceneMenu";
import { SceneSwitcher } from "@/components/SceneSwitcher";
import { SceneTabs, type SceneHandlers } from "@/components/SceneTabs";
import { TableMenu, type TableMenuActions } from "@/components/TableMenu";
import type { QuickNpc } from "@/components/QuickNpcForm";
import { createId } from "@/utils/id";
import { canvasTheme } from "@/utils/tabletop/stage/canvasTheme";
import { ShortcutsDialog } from "@/components/ShortcutsDialog";
import { DEFAULT_TOOL_SETTINGS, ToolOptions, type SceneActions } from "@/components/ToolOptions";
import { TOOLS, ToolRail } from "@/components/ToolRail";
import { FocusDrawer, TokenDrawer } from "@/components/TokenDrawer";
import {
  drawerEntries,
  libraryDrawerEntries,
  type DrawerKind,
  type DrawerSource,
} from "@/utils/tabletop/shell/tokenDrawer";
import type { Crumb } from "@/components/Crumbs";
import { TopBar } from "@/components/TopBar";
import { Board } from "@/components/Board";
import { findEntity, sameKind, sameRef, type Sketch } from "@/utils/tabletop/stage/gestures";
import { searchBy } from "@/utils/search";
import { centerAt, fitViewport, frameBox, zoomAt } from "@/utils/tabletop/stage/viewport";
import { useAutoPanels, useFollowTurn } from "@/utils/tabletop/editor/preferences";
import { usePings, useSketches } from "@/hooks/live/usePings";
import { PingMarks } from "@/components/PingMarks";
import { SketchMarks } from "@/components/SketchMarks";
import { TurnRing } from "@/components/TurnRing";
import { DoorSelection } from "@/components/DoorSelection";
import { formatTemplateMeters } from "@/components/MarkLayer";
import { TemplateSelection } from "@/components/TemplateSelection";
import { boundsOf, entityBox } from "@/utils/tabletop/stage/transform";
import { plural } from "@/utils/format";
import type {
  AccountLibrary,
  CloudControls,
  DockPanelId,
  EditorAction,
  EditorStore,
  LiveHost,
  MenuExtra,
  SaveStatus,
  ToolId,
  ToolSettings,
  Viewport,
} from "@/types/editor";
import type {
  EntityRef,
  Point,
  ProgressClock,
  TabletopDocument,
  TokenEntity,
} from "@/types/tabletop";
import { masterSoundFetcher } from "@/utils/sound/remoteFile";
import { SoundChip } from "@/components/SoundChip";
import { YoutubeScreens } from "@/components/YoutubeScreens";
import { useSoundBroadcast } from "@/hooks/live/useSoundBroadcast";
import { useTableSound } from "@/hooks/tabletop/useTableSound";
import { useUnusedSoundCleanup } from "@/hooks/tabletop/useUnusedSoundCleanup";
import { removeFromScene } from "@/hooks/tabletop/removeFromScene";
import { useDocumentEdit } from "@/hooks/tabletop/useDocumentEdit";
import { useArrivingCreature } from "@/hooks/tabletop/useArrivingCreature";
import { useLibraryPlacement } from "@/hooks/tabletop/useLibraryPlacement";
import { useSceneClipboard } from "@/hooks/tabletop/useSceneClipboard";
import { useTableFiles } from "@/hooks/tabletop/useTableFiles";
import { useTableMarks } from "@/hooks/tabletop/useTableMarks";
import { useCampaignSystem } from "@/hooks/campaigns/queries";
import { patchClock } from "@/utils/tabletop/model/clocks";
import { dangerCheck } from "@/utils/systems/survival/rules";
import { SURVIVAL_SYSTEM } from "@/utils/systems/systems";
import { useTableRolls } from "@/hooks/tabletop/useTableRolls";
import { useTriggerZones } from "@/hooks/tabletop/useTriggerZones";
import {
  downloadDocument,
  downloadPackage,
  downloadScene,
} from "@/utils/tabletop/editor/documentFiles";
import { IMAGE_ACCEPT } from "@/utils/tabletop/editor/imageFiles";
import { TableTour } from "@/components/TableTour";
import {
  chromeInsets,
  useCompactLayout,
  useDock,
  touringDock,
  useWindowSize,
} from "@/utils/tabletop/editor/layout";
import { useEditorShortcuts } from "@/utils/tabletop/editor/shortcuts";
import { tourSteps } from "@/utils/tabletop/editor/tour";
import { useTableTour } from "@/hooks/tabletop/useTableTour";
import { useSaveState } from "@/hooks/tabletop/useSaveState";
import { useEditorSnapshot } from "@/utils/tabletop/editor/store";
import { isOrdem } from "@/utils/systems/systems";
import { startingLife } from "@/utils/tabletop/model/creatureToken";
import { useNewCreature } from "@/hooks/tabletop/useNewCreature";
import { useSheetLinks } from "@/hooks/tabletop/useLinkedSheets";
import { barsOf, linkedCharacterIds, poolOf } from "@/utils/tabletop/model/linkedVitals";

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

interface SheetPeek {
  characterId: string;
  selection: EntityRef[];
}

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
  const compact = useCompactLayout();
  const blank = isEmptyScene(activeScene(document));
  const forge = live.target.tabletopId !== null;
  const waiting = !document.shownToPlayers;
  const steps = useMemo(() => tourSteps({ blank, forge, waiting }), [blank, forge, waiting]);
  const tour = useTableTour(steps, Boolean(banner));
  const [chosenTool, setToolState] = useState<ToolId>("select");
  const tool = tour.step?.tool ?? chosenTool;
  const [drawerHidden, setDrawerHidden] = useState(false);
  const setTool = (next: SetStateAction<ToolId>) => {
    setDrawerHidden(false);
    setToolState(next);
  };
  const pickTool = (next: ToolId) => {
    const reopensDrawer = next === "token" && drawerHidden;
    setTool(next === tool && next !== "select" && !reopensDrawer ? "select" : next);
  };
  const [settings, setSettings] = useState<ToolSettings>(DEFAULT_TOOL_SETTINGS);
  const [selection, setSelection] = useState<EntityRef[]>([]);
  const [asPlayer, setAsPlayer] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [chosenViewport, setChosenViewport] = useState<Viewport | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [removingSceneId, setRemovingSceneId] = useState<string | null>(null);
  const [revealing, setRevealing] = useState(false);
  const [sheetPeek, setSheetPeek] = useState<SheetPeek | null>(null);
  const [inspectedKey, setInspectedKey] = useState<string | null>(null);
  const [tokenTab, setTokenTab] = useState<TokenTab>("quick");
  const [drawerKind, setDrawerKind] = useState<DrawerKind>("sheets");
  const [drawerQuery, setDrawerQuery] = useState("");
  const drawerSearch = useDeferredValue(drawerQuery);
  const importRef = useRef<HTMLInputElement>(null);
  const mapRef = useRef<HTMLInputElement>(null);
  const chooseMap = () => mapRef.current?.click();
  const openPlayers = () => window.open(live.playersPath, "dicenode-jogadores");
  const firstPanel = document.shownToPlayers ? "initiative" : "library";
  const dock = touringDock(useDock(firstPanel), tour.step, compact);
  const autoPanels = useAutoPanels();
  const windowSize = useWindowSize();
  const save = useSaveState(saveStatus, cloud);
  const home = useMemo(
    () => fitViewport(windowSize.width, windowSize.height, chromeInsets(compact, windowSize.width)),
    [windowSize.width, windowSize.height, compact],
  );
  const togglePanels = () => {
    if (dock.anyOpen) {
      dock.close();
      return;
    }
    setSelection([]);
    dock.show(firstPanel);
  };
  const revealPanel = (panel: DockPanelId) => {
    if (autoPanels) {
      dock.show(panel);
    }
  };
  const viewport = chosenViewport ?? home;
  const scene = activeScene(document);
  const liveScene = playerScene(document);
  const selectedToken =
    selection.length === 1 && selection[0]?.kind === "token"
      ? scene.tokens.find((token) => token.id === selection[0]?.id)
      : undefined;
  const hasSelection = selection.some((ref) => findEntity(scene, ref));
  const peekedId =
    !hasSelection && sheetPeek?.selection === selection ? sheetPeek.characterId : null;
  const selectionKey = selection.map(({ id }) => id).join(" ");
  const waitsForMore = selection.length > 1 && selectionKey !== inspectedKey;
  const focused = (hasSelection && !selectedToken && !waitsForMore) || peekedId !== null;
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
    leading: live.leading,
    drags: playerMoves,
    onTokenPatch: (request, from, allowed) =>
      store.executeForPlayer(
        playerTokenPatch(store.getSnapshot().document, request, from, allowed),
      ),
    onDrawRequest: (request, from, allowed) =>
      store.executeForPlayer(
        acceptPlayerStroke(store.getSnapshot().document, request, from, allowed),
      ),
  });
  const air = airState(broadcast.pause, broadcast.connection.status, broadcast.players.length);
  const playerMovers = useMemo(() => new Set(playerMoves.previews.keys()), [playerMoves.previews]);
  const boardScene = useMemo(() => {
    const moved =
      broadcast.settings.ownTokensMovable && scene.id === liveScene.id
        ? sceneWithPlayerMoves(scene, playerMoves.previews)
        : scene;
    return asPlayer ? playerView(moved) : moved;
  }, [broadcast.settings.ownTokensMovable, scene, liveScene.id, playerMoves.previews, asPlayer]);
  const edit = useDocumentEdit(store);
  const {
    drawing: selectedDrawing,
    door: selectedDoor,
    template: selectedTemplate,
    selectMark,
    runOnMark,
  } = useTableMarks({ scene, active: selection.length === 0, edit });

  const newCreature = useNewCreature({
    system: links.system,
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
  useArchiveMirror(store, live.target.tabletopId !== null ? account : undefined);
  const boardTokenImages = useTokenImages(
    boardScene.tokens,
    document.tokenLibrary,
    document.images,
  );
  const liveTokenImages = useTokenImages(liveScene.tokens, document.tokenLibrary, document.images);
  const leading = live.leading ?? true;
  const leadsSound = live.sounding ?? leading;
  const { output } = broadcast.settings;
  const [fetchSound] = useState(() => masterSoundFetcher(live.target.tabletopId));
  const sound = useTableSound({
    store,
    scene,
    liveScene,
    leading: leadsSound,
    output,
    fetchFile: fetchSound,
  });
  useSoundBroadcast({ broadcast, sound, shown: document.shownToPlayers, leading });
  useUnusedSoundCleanup();
  useTriggerZones(liveScene, (token, zone) => {
    if (document.options.triggerAlerts) {
      const moved = zone.onLeave ? "saiu de" : "entrou em";
      toast(
        zone.label ? `${token.name}: ${zone.label}` : `${token.name} ${moved} uma zona de gatilho.`,
      );
    }
    if (!leadsSound) {
      return;
    }
    if (zone.once) {
      store.navigate((current) => withSpentTrigger(current, liveScene.id, zone.id));
    }
    if (zone.stopsMusic) {
      sound.stopChannel(liveScene.id, "music");
    }
    const item = document.audioLibrary.find((entry) => entry.id === zone.soundId);
    if (item) {
      sound.start(liveScene.id, item);
    }
  });

  const changeViewport = useCallback(
    (update: SetStateAction<Viewport>) =>
      setChosenViewport((current) =>
        typeof update === "function" ? update(current ?? home) : update,
      ),
    [home],
  );

  const [pings, addPing] = usePings();
  const [sketches, addSketch] = useSketches();
  const followTurn = useFollowTurn();
  const { combatants, currentTurnIndex, round } = document.initiative;
  const turnTokenId = combatants[currentTurnIndex]?.tokenId;
  const turnToken =
    followTurn && turnTokenId ? scene.tokens.find((token) => token.id === turnTokenId) : undefined;
  const turnKey = turnToken ? `${round}:${currentTurnIndex}:${turnToken.id}` : null;
  const seenTurn = useRef(turnKey);
  const goToTurn = useEffectEvent(() => {
    if (turnToken) {
      changeViewport((current) => centerAt(home, current, turnToken));
    }
  });
  useEffect(() => {
    if (turnKey !== null && turnKey !== seenTurn.current) {
      goToTurn();
    }
    seenTurn.current = turnKey;
  }, [turnKey]);

  const ping = (point: Point) => {
    addPing(point);
    if (scene.id === liveScene.id) {
      broadcast.ping(point);
    }
  };

  const sketch = (drawn: Sketch) => {
    addSketch(drawn);
    if (scene.id === liveScene.id) {
      broadcast.sketch(drawn);
    }
  };

  const selectEntity = useCallback(
    (ref: EntityRef, additive: boolean) => {
      selectMark(null);
      const picked = withGroups(activeScene(store.getSnapshot().document), [ref]);
      setSelection((current) => {
        if (!additive) {
          return picked;
        }
        const others = current.filter((other) => !picked.some((one) => sameRef(other, one)));
        return current.some((other) => sameRef(other, ref)) ? others : [...others, ...picked];
      });
    },
    [selectMark, store],
  );

  const placeFromLibrary = useLibraryPlacement({ store, account, onPlaced: setSelection });
  useArrivingCreature(account, (id) =>
    placeFromLibrary({ kind: "token", id }, viewport, 1, true, { visible: false }),
  );
  const { replacement, setReplacement, dropFiles, importFile } = useTableFiles({
    sceneId: scene.id,
    edit,
    onSceneImported: () => setSelection([]),
  });
  const clipboard = useSceneClipboard({ scene, edit, onPasted: setSelection });

  const addToInitiative = (tokens: TokenEntity[]) => {
    const drafts = tokens.map(({ name, id, color }) => ({ name, tokenId: id, color }));
    const leftOut = combatantsLeftOut(document.initiative, drafts);
    edit((current) => updateInitiative(current, (state) => addCombatants(state, drafts)));
    if (leftOut > 0) {
      toast(
        `${plural(leftOut, "token ficou", "tokens ficaram")} fora da ordem de ação, que aceita até ${MAX_INITIATIVE_COMBATANTS}.`,
      );
    }
    revealPanel("initiative");
  };

  const [damage, setDamage] = useState<DamageStart | null>(null);
  const { rolls, roll } = useTableRolls(account?.campaignId ?? null, () => revealPanel("dice"));

  const system = useCampaignSystem(account?.campaignId ?? null);
  const testDanger = (clock: ProgressClock) => {
    const { total } = roll({ sides: 6, label: clock.name });
    const { arrives, filled } = dangerCheck(clock.filled, total);
    if (arrives) edit((current) => patchClock(current, clock.id, { filled }));
    toast(
      arrives
        ? `Saiu ${total}: o perigo chega, e ${clock.name} volta para 1.`
        : `Saiu ${total}: nada chega ainda.`,
    );
  };

  const closeFocus = () => {
    setInspectedKey(null);
    setTokenTab("quick");
    setSelection([]);
    setSheetPeek(null);
  };

  const startTour = () => {
    closeFocus();
    selectMark(null);
    setAsPlayer(false);
    tour.start();
  };

  const finishTour = () => {
    tour.finish();
    toast(
      `Para rever, abra ${compact ? "Mesa" : "Mais"}, no alto da tela, e escolha Como usar a mesa.`,
    );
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

  const selectedEntities = (): CopiedEntity[] =>
    selection.flatMap((ref): CopiedEntity[] => {
      if (ref.kind === "token") {
        const entity = scene.tokens.find((token) => token.id === ref.id);
        return entity ? [{ kind: "token", entity }] : [];
      }
      const entity = scene.objects.find((object) => object.id === ref.id);
      return entity ? [{ kind: "object", entity }] : [];
    });

  const runAction = (action: EditorAction) => {
    if (runOnMark(action)) {
      return;
    }
    switch (action.type) {
      case "tool":
        setTool(action.tool);
        return;
      case "nextVariant": {
        const tokens = scene.tokens.filter((token) =>
          selection.some((ref) => ref.kind === "token" && ref.id === token.id),
        );
        const first = tokens[0];
        const item = document.tokenLibrary.find((entry) => entry.id === first?.libraryId);
        const next = item && first ? nextVariantId(item, first.variantId) : null;
        const sameSource = tokens
          .filter((token) => token.libraryId === item?.id)
          .map((token) => token.id);
        if (next) {
          edit((current) => chooseVariant(current, scene.id, sameSource, next));
        }
        return;
      }
      case "tokenPose": {
        const variant = document.tokenLibrary.find((item) => item.id === selectedToken?.libraryId)
          ?.variants[action.index];
        if (selectedToken && variant) {
          edit((current) => chooseVariant(current, scene.id, [selectedToken.id], variant.id));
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
        closeFocus();
        setTool((current) => (current === "token" ? "select" : current));
        return;
      case "zoom":
        changeViewport((current) => zoomAt(current, current, action.factor));
        return;
      case "resetView":
        setChosenViewport(null);
        return;
      case "frameSelection": {
        const boxes = selection.flatMap((ref) => {
          const entity = findEntity(scene, ref);
          return entity ? [entityBox(entity)] : [];
        });
        if (boxes.length > 0) {
          setChosenViewport(frameBox(home, boundsOf(boxes)));
        }
        return;
      }
      case "toggleLabels":
        edit((current) => toggleTokenLabels(current, scene.id, selection));
        return;
      case "mirror": {
        const chosen = selectedEntities();
        if (chosen.length > 0) {
          const flipped = !chosen.every(({ entity }) => entity[action.axis]);
          edit((current) =>
            setEntityFlags(current, scene.id, selection, { [action.axis]: flipped }),
          );
        }
        return;
      }
      case "toggleLock": {
        const chosen = selectedEntities();
        if (chosen.length > 0) {
          const locked = chosen.some(({ entity }) => !entity.locked);
          edit((current) => setEntityFlags(current, scene.id, selection, { locked }));
        }
        return;
      }
      case "toggleVisible": {
        const chosen = selectedEntities();
        if (chosen.length > 0) {
          const visible = chosen.some(({ entity }) => !entity.visible);
          edit((current) => setEntityFlags(current, scene.id, selection, { visible }));
        }
        return;
      }
      case "rotate":
        edit((current) => rotateEntities(current, scene.id, selection, action.degrees));
        return;
      case "copy":
        clipboard.copy(selectedEntities());
        return;
      case "paste":
        clipboard.paste();
        return;
      case "palette":
      case "find":
        setPaletteOpen(true);
        return;
      case "playerView":
        setAsPlayer((current) => !current);
        return;
      case "stopSound":
        sound.stopAll();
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
        if (hasSelection) {
          setSelection(removeFromScene(edit, scene, selection));
        }
        return;
      case "nudge": {
        const step = scene.grid.size;
        edit((current) =>
          shiftEntities(current, scene.id, selection, { x: action.dx * step, y: action.dy * step }),
        );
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

  const createQuickNpc = ({ name, hp, data }: QuickNpc) => {
    const tokenId = createId("token");
    edit((current) =>
      placeToken(current, scene.id, viewport, canvasTheme.chalk, tokenId, {
        name,
        ...startingLife(links.system, hp),
      }),
    );
    newCreature?.onTokenPlaced(tokenId, data);
    if (!compact) {
      setSelection([{ kind: "token", id: tokenId }]);
    }
    setDrawerHidden(compact);
  };

  const requestSceneRemoval = (sceneId: string) =>
    document.shownToPlayers && sceneId === liveScene.id
      ? setRemovingSceneId(sceneId)
      : removeScene(sceneId);

  const changeAir = (
    air: Pick<TabletopDocument, "playerSceneId" | "shownToPlayers">,
    notice: string,
  ) => {
    const { playerSceneId, shownToPlayers } = store.getSnapshot().document;
    store.navigate((current) => ({ ...current, ...air }));
    toastUndo(notice, () =>
      store.navigate((current) => ({ ...current, playerSceneId, shownToPlayers })),
    );
  };

  const hideFromPlayers = () =>
    changeAir(
      { playerSceneId: liveScene.id, shownToPlayers: false },
      "Os jogadores voltaram para a tela de espera.",
    );

  const goLive = () => {
    changeAir(
      { playerSceneId: scene.id, shownToPlayers: true },
      `Os jogadores agora veem ${scene.name}.`,
    );
    revealPanel("monitor");
    if (live.target.tabletopId !== null && live.assetIdOf) {
      const current = store.getSnapshot().document;
      const targetScene = activeScene(current);
      const sceneImages = collectImages({
        scene: targetScene,
        objectImages: liveObjectImages(current, targetScene),
      });
      if (sceneImages.length > 0) {
        const assetIdOf = live.assetIdOf;
        void Promise.all(sceneImages.map(imageKey)).then((keys) => {
          if (keys.some((key) => !assetIdOf(key))) {
            toast("Os jogadores verão o mapa assim que ele terminar de ser enviado.");
          }
        });
      }
    }
  };

  const applyFog = (hidden: boolean) => edit((current) => coverFog(current, scene.id, hidden));

  const sceneActions: SceneActions = {
    coverFog: (hidden) =>
      !hidden && scene.id === liveScene.id ? setRevealing(true) : applyFog(hidden),
    clearDrawings: () => edit((current) => clearDrawings(current, scene.id), "Desenhos apagados."),
    clearDoors: () => edit((current) => clearDoors(current, scene.id), "Portas apagadas."),
    clearTemplates: () => {
      selectMark(null);
      edit((current) => clearTemplates(current, scene.id), "Áreas apagadas.");
    },
  };

  const exportExtras: MenuExtra[] = [
    {
      label: "Baixar a mesa com os sons",
      run: () =>
        void downloadPackage(store.getSnapshot().document, fetchSound).catch(() =>
          toast("Não deu para baixar a mesa com os sons. Tente de novo."),
        ),
    },
    {
      label: "Baixar uma cópia desta cena",
      run: () =>
        void downloadScene(store.getSnapshot().document, scene.id, fetchSound).catch(() =>
          toast("Não deu para baixar a cena. Tente de novo."),
        ),
    },
  ];

  const parent = trail.at(-2);
  const back = { label: parent?.label ?? "Início", to: parent?.to ?? "/" };
  const place = trail.length > 2 && parent ? parent.label : document.title;
  const activeIsLive = document.shownToPlayers && scene.id === playerScene(document).id;
  const sceneHandlers: SceneHandlers = {
    onSelect: selectScene,
    onAdd: createScene,
    onRename: renameScene,
    onDelete: requestSceneRemoval,
  };
  const menu: TableMenuActions = {
    onSettings: () => setSettingsOpen(true),
    onGuide: startTour,
    onRedo: store.redo,
    canRedo,
    onPalette: () => setPaletteOpen(true),
    onHelp: () => setHelpOpen(true),
    onExport: () => downloadDocument(store.getSnapshot().document),
    onImport: () => importRef.current?.click(),
    onNewTable: () => setReplacement(createBlankDocument()),
    extras: [...exportExtras, ...menuExtras],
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
    { id: "live", group: "Cena", label: `Mostrar ${scene.name} aos jogadores`, run: goLive },
    { id: "undo", group: "Mesa", label: "Desfazer", run: () => store.undo() },
    { id: "redo", group: "Mesa", label: "Refazer", run: () => store.redo() },
    {
      id: "view",
      group: "Mesa",
      label: "Ver o mapa inteiro",
      run: () => setChosenViewport(null),
    },
    { id: "export", group: "Mesa", label: "Baixar uma cópia da mesa", run: menu.onExport },
    ...exportExtras.map((extra) => ({
      id: `extra-${extra.label}`,
      group: "Mesa",
      label: extra.label,
      run: extra.run,
    })),
    { id: "import", group: "Mesa", label: "Abrir um arquivo de mesa ou cena", run: menu.onImport },
    {
      id: "player-view",
      group: "Mesa",
      label: asPlayer ? "Ver o mapa sem a névoa" : "Ver o mapa com a névoa",
      run: () => setAsPlayer((current) => !current),
    },
    { id: "help", group: "Mesa", label: "Atalhos", run: menu.onHelp },
    {
      id: "settings",
      group: "Mesa",
      label: "Configurações da mesa",
      run: () => setSettingsOpen(true),
    },
  ];

  const findToken = (token: TokenEntity) => {
    setSelection([{ kind: "token", id: token.id }]);
    changeViewport((current) => centerAt(home, current, token));
  };

  const tokenPlace = (tokenId: string) => {
    for (const entry of document.scenes) {
      const token = entry.tokens.find(({ id }) => id === tokenId);
      if (token) {
        return { sceneId: entry.id, token };
      }
    }
    return null;
  };

  const focusCombatant = (tokenId: string) => {
    const place = tokenPlace(tokenId);
    if (!place) {
      toast("O token desta pessoa não está mais em nenhuma cena.");
      return;
    }
    if (place.sceneId !== scene.id) {
      selectScene(place.sceneId);
    }
    findToken(place.token);
    if (compact) {
      dock.close();
    }
  };

  const queryCommands = (query: string): PaletteCommand[] => {
    const { expression } = parseTypedDice(query);
    const rolls: PaletteCommand[] = expression
      ? [
          {
            id: "roll",
            group: "Dados",
            label: `Rolar ${formatExpression(expression)}`,
            run: () => roll({ ...expression, mode: "sum", label: formatExpression(expression) }),
          },
        ]
      : [];
    const tokens: PaletteCommand[] = query.trim()
      ? searchBy(scene.tokens, query, ["name"])
          .slice(0, 10)
          .map((token) => ({
            id: `find-${token.id}`,
            group: "Token",
            label: token.visible ? token.name : `${token.name} (escondido dos jogadores)`,
            run: () => findToken(token),
          }))
      : [];
    return [...rolls, ...tokens];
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
          onPlace={(drop, count) => placeFromLibrary(drop, viewport, count)}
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
          onCoverFog={sceneActions.coverFog}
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
      content: (
        <InitiativePanel
          initiative={withTokenNames(document)}
          edit={edit}
          tokenOf={(tokenId) => {
            const token = tokenPlace(tokenId)?.token;
            return (
              token && {
                hp: poolOf(token, links.sheets, "hp"),
                hpName: barsOf(token, links.sheets)[0]?.name,
                color: token.color,
                imageUrl: tokenImageData(document, token) ?? undefined,
              }
            );
          }}
          onFocusToken={focusCombatant}
        />
      ),
    },
    {
      id: "clocks",
      ...PANELS.clocks,
      content: (
        <ClocksPanel
          clocks={document.clocks}
          resources={document.resources}
          worldHour={document.worldHour}
          edit={edit}
          onTestDanger={system === SURVIVAL_SYSTEM ? testDanger : undefined}
        />
      ),
    },
    {
      id: "dice",
      ...PANELS.dice,
      content: (
        <DicePanel
          rolls={rolls}
          campaignId={account?.campaignId ?? null}
          onRoll={roll}
          onApply={({ total, damageText = "" }) => {
            const tokens = selection.filter((ref) => ref.kind === "token");
            setDamage({
              amount: total,
              type: damageTypeIn(damageText),
              tokenIds: tokens.length > 1 ? tokens.map((ref) => ref.id) : [],
            });
          }}
        />
      ),
    },
    {
      id: "audio",
      ...PANELS.audio,
      content: (
        <AudioPanel
          store={store}
          sound={sound}
          output={output}
          onOutput={(next) => broadcast.updateSettings({ output: next })}
          remote={live.target.tabletopId !== null}
          signedIn={account !== undefined}
          fetchFile={fetchSound}
          edit={edit}
        />
      ),
    },
    {
      id: "monitor",
      ...PANELS.monitor,
      content: (
        <PlayerMonitor
          scene={liveScene}
          number={sceneNumber(document.scenes, liveScene.id)}
          waiting={!document.shownToPlayers}
          air={air}
          pause={broadcast.pause}
          objectImages={objectImages}
          tokenImages={liveTokenImages}
          display={document.options}
          linkPath={live.target.tabletopId !== null ? live.playersPath : null}
          playerView={asPlayer}
          onOpen={openPlayers}
          onTogglePlayerView={() => runAction({ type: "playerView" })}
          overlay={
            <>
              <PointerMarks pointers={broadcast.pointers} />
              {scene.id === liveScene.id && (
                <>
                  <SketchMarks sketches={sketches} />
                  <PingMarks pings={pings} />
                </>
              )}
            </>
          }
        >
          <LiveConsole
            connection={broadcast.connection}
            onRetry={broadcast.retry}
            oversized={broadcast.oversized}
            players={broadcast.players}
            settings={broadcast.settings}
            remote={live.target.tabletopId !== null}
            owners={live.owners}
            onSettings={broadcast.updateSettings}
            pause={broadcast.pause}
            onPause={broadcast.setPause}
            poll={broadcast.poll}
            votes={broadcast.votes}
            onPoll={broadcast.openPoll}
            onClearPlayerDrawings={() =>
              edit(
                (current) => removePlayerDrawings(current, liveScene.id),
                "Desenhos dos jogadores apagados.",
              )
            }
          />
        </PlayerMonitor>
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
                highlight={broadcast.highlight}
                onHighlight={broadcast.setHighlight}
              />
            ),
          },
        ]
      : []),
  ];

  return (
    <>
      {banner}
      <div
        className="[--bar:58px] [--edge:12px] [--rail-space:156px] [--dock-card-width:clamp(346px,27vw,380px)] [--tray-space:calc(var(--dock-card-width)+12px)] [--dock-space:88px] relative isolate h-dvh overflow-hidden bg-bg not-data-compact:max-xl:[--dock-card-width:300px] data-compact:[--dock-card-width:min(480px,calc(100vw-16px))] data-compact:[--strip:60px] landscape:data-compact:[--strip:0px] data-compact:[--rail-space:0px] data-compact:[--tray-space:0px] data-compact:[--dock-space:calc(76px+env(safe-area-inset-bottom))]"
        inert={!!banner}
        data-compact={compact ? "" : undefined}
        data-dock-open={dock.anyOpen ? "" : undefined}
        data-touring={tour.step ? "" : undefined}
      >
        <TopBar
          title={document.title}
          back={back}
          canUndo={canUndo}
          activeIsLive={activeIsLive}
          scene={
            <SceneMenu
              onSelect={selectScene}
              onAdd={createScene}
              scenes={document.scenes}
              active={scene}
              liveSceneId={document.shownToPlayers ? liveScene.id : null}
              place={place}
              save={save}
              compact={compact}
              tableMenu={menu}
            />
          }
          air={
            <AirControl
              activeName={scene.name}
              liveScene={document.shownToPlayers ? liveScene : null}
              library={document}
              activeIsLive={activeIsLive}
              air={air}
              screens={broadcast.players.length}
              onShow={goLive}
              onHide={hideFromPlayers}
              onOpenPlayers={openPlayers}
              onOpenMonitor={() => dock.show("monitor")}
              onShowDocument={forgeTabletopId === null ? undefined : () => dock.show("forge")}
            />
          }
          onUndo={store.undo}
          menu={!compact && <TableMenu {...menu} />}
        />
        <ToolRail
          tool={tool}
          panelOpen={dock.anyOpen}
          showMenu={tour.step?.toolMenu ?? false}
          onToolChange={pickTool}
          onCustomize={() => setSettingsOpen(true)}
          onTogglePanel={togglePanels}
        />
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
                onDamage={(tokens) =>
                  setDamage({ amount: 0, type: "", tokenIds: tokens.map((token) => token.id) })
                }
                links={links}
              />
            )}
          </FocusDrawer>
        ) : (
          <TokenDrawer
            open={tool === "token" && !drawerHidden}
            entries={tool === "token" ? drawerList() : []}
            kind={drawerKind}
            onKindChange={setDrawerKind}
            counts={{
              sheets: drawerSource?.sheets.length ?? 0,
              creatures: drawerSource?.creatures.length ?? 0,
            }}
            query={drawerQuery}
            onQueryChange={setDrawerQuery}
            onPlace={(drop) => {
              placeFromLibrary(drop, viewport, 1, !compact);
              setDrawerHidden(compact);
            }}
            onOpenSheet={openSheet}
            onClose={() => setTool("select")}
            guest={!drawerSource}
            quickNpc={
              newCreature && {
                keepsSheet: newCreature.keepsSheet,
                ordem: isOrdem(links.system),
                onCreate: createQuickNpc,
              }
            }
          />
        )}
        <ZoomControls
          zoom={viewport.zoom}
          onZoom={(factor) => runAction({ type: "zoom", factor })}
          onReset={() => runAction({ type: "resetView" })}
        />
        <SoundChip voices={sound.voices} onOpen={() => dock.show("audio")} onStop={sound.stopAll} />
        <YoutubeScreens className="absolute z-2 grid gap-2 left-2 top-[calc(var(--bar)+var(--strip,0px)+60px)] not-in-data-compact:left-(--rail-space) not-in-data-compact:top-[calc(var(--bar)+var(--edge)+54px)]" />
        <main className="absolute inset-0">
          {compact && (
            <SceneSwitcher
              {...sceneHandlers}
              scenes={document.scenes}
              library={document}
              active={scene}
              liveSceneId={document.shownToPlayers ? liveScene.id : null}
            />
          )}
          <SceneTabs
            {...sceneHandlers}
            scenes={document.scenes}
            library={document}
            activeSceneId={scene.id}
            liveSceneId={document.shownToPlayers ? liveScene.id : null}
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
              tokenImages={boardTokenImages}
              glidingTokens={playerMovers}
              audience={asPlayer ? "players" : "master"}
              display={document.options}
              onViewportChange={changeViewport}
              onSelect={(refs) => {
                selectMark(null);
                setSelection(refs);
              }}
              onSelectDrawing={(id) => {
                setSelection([]);
                selectMark({ kind: "drawing", id });
              }}
              selectedDoorId={selectedDoor?.id ?? null}
              onSelectDoor={(id) => {
                setSelection([]);
                selectMark({ kind: "door", id });
              }}
              selectedTemplateId={selectedTemplate?.id ?? null}
              onSelectTemplate={(id) => {
                setSelection([]);
                selectMark({ kind: "template", id });
                setTool("select");
              }}
              onSelectEntity={selectEntity}
              onEdit={edit}
              onDropFiles={(files) => void dropFiles(files)}
              onDropLibrary={placeFromLibrary}
              onGoLive={goLive}
              onChooseMap={chooseMap}
              onPlaceToken={() => setTool("token")}
              onPreview={broadcast.preview}
              onPing={ping}
              onSketch={sketch}
              onHover={clipboard.trackPointer}
              onRuler={(shown) => {
                if (scene.id === liveScene.id) {
                  broadcast.ruler(shown);
                }
              }}
              onSelectSame={(ref) => setSelection(sameKind(scene, ref))}
              marks={
                <>
                  {selectedDrawing && (
                    <polyline
                      className="fill-none stroke-text [stroke-opacity:0.5] [stroke-dasharray:7_9] pointer-events-none"
                      points={polylinePoints(selectedDrawing.points)}
                      strokeWidth={selectedDrawing.size + 14}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}
                  {selectedDoor && (
                    <DoorSelection door={selectedDoor} handle={scene.grid.size / 5} />
                  )}
                  {selectedTemplate && (
                    <TemplateSelection template={selectedTemplate} zoom={viewport.zoom} />
                  )}
                  {turnToken && <TurnRing token={turnToken} />}
                  <SketchMarks sketches={sketches} />
                  <PingMarks pings={pings} />
                </>
              }
              selectionCard={
                selectedToken &&
                !(compact && tool === "token" && !drawerHidden) && (
                  <TokenQuickCard
                    key={selectedToken.id}
                    scene={scene}
                    token={selectedToken}
                    edit={edit}
                    links={links}
                    creatureLinks={creatureLinks}
                    owners={live.owners}
                    image={tokenImageData(document, selectedToken)}
                    variants={
                      <TokenVariantsSection
                        token={selectedToken}
                        document={document}
                        sceneId={scene.id}
                        edit={edit}
                        account={account}
                        cloud={live.target.tabletopId !== null}
                      />
                    }
                    tab={tokenTab}
                    onTabChange={setTokenTab}
                    onRoll={roll}
                    onAction={runAction}
                    onAddToInitiative={addToInitiative}
                    onClose={closeFocus}
                  />
                )
              }
              selectionActions={
                hasSelection &&
                !selectedToken &&
                !asPlayer && (
                  <SelectionActions
                    entities={selectedEntities().map(({ entity }) => entity)}
                    onMore={waitsForMore ? () => setInspectedKey(selectionKey) : undefined}
                    onAction={runAction}
                  />
                )
              }
              tokenInit={newCreature?.tokenInit}
              onTokenPlaced={newCreature?.onTokenPlaced}
              options={
                <ToolOptions
                  tool={tool}
                  onToolChange={setTool}
                  settings={settings}
                  onChange={(patch) => setSettings((current) => ({ ...current, ...patch }))}
                  actions={sceneActions}
                  sounds={document.audioLibrary}
                  drawing={
                    selectedDrawing && {
                      color: selectedDrawing.color,
                      onColor: (color) =>
                        edit((current) =>
                          recolorDrawing(current, scene.id, selectedDrawing.id, color),
                        ),
                      onRotate: (degrees) => runAction({ type: "rotate", degrees }),
                      onRemove: () => runAction({ type: "delete" }),
                    }
                  }
                  door={selectedDoor && { onRemove: () => runAction({ type: "delete" }) }}
                  templateCount={scene.templates.length}
                  template={
                    selectedTemplate && {
                      id: selectedTemplate.id,
                      shape: selectedTemplate.shape,
                      label: selectedTemplate.label,
                      color: selectedTemplate.color,
                      meters: formatTemplateMeters(selectedTemplate, scene.grid),
                      trigger: selectedTemplate.trigger ? selectedTemplate : null,
                      onTrigger: (patch) =>
                        edit((current) =>
                          patchTemplate(current, scene.id, selectedTemplate.id, patch),
                        ),
                      onLabel: (label) =>
                        edit((current) =>
                          patchTemplate(current, scene.id, selectedTemplate.id, { label }),
                        ),
                      onColor: (color) =>
                        edit((current) =>
                          patchTemplate(current, scene.id, selectedTemplate.id, { color }),
                        ),
                      onRotate: (degrees) => runAction({ type: "rotate", degrees }),
                      onRemove: () => runAction({ type: "delete" }),
                    }
                  }
                />
              }
            />
          </SceneTabs>
        </main>
        <PanelDock
          entries={panels}
          isOpen={dock.isOpen}
          onToggle={dock.toggle}
          onCollapse={dock.close}
        />
        <input
          ref={importRef}
          type="file"
          accept="application/json,.json,.dicenode"
          className="absolute size-px overflow-hidden [clip-path:inset(50%)]"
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
          extra={queryCommands}
        />
        <input
          ref={mapRef}
          type="file"
          accept={IMAGE_ACCEPT}
          className="absolute size-px overflow-hidden [clip-path:inset(50%)]"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(event) => {
            void dropFiles([...(event.currentTarget.files ?? [])]);
            event.currentTarget.value = "";
          }}
        />
        {damage && (
          <DamageDialog
            start={damage}
            scene={scene}
            edit={edit}
            links={links}
            creatures={account?.creatures}
            onClose={() => setDamage(null)}
          />
        )}
        <ShortcutsDialog open={helpOpen} onOpenChange={setHelpOpen} />
        {tour.step && (
          <TableTour steps={steps} index={tour.index} onGo={tour.go} onFinish={finishTour} />
        )}
        <TableSettings
          open={settingsOpen}
          onOpenChange={setSettingsOpen}
          options={document.options}
          onOptions={(patch) => edit((current) => setTableOptions(current, patch))}
          remote={live.target.tabletopId !== null}
          panels={dockIds}
        />
        <ConfirmDialog
          open={revealing}
          onOpenChange={setRevealing}
          title="Limpar a névoa da cena no ar?"
          description="Os jogadores veem o mapa inteiro na hora. Ctrl+Z devolve a névoa, mas o que eles já viram não volta."
          confirmLabel="Limpar a névoa"
          tone="danger"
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
          description="Esta cena está no ar. Os jogadores voltam para a tela de espera até você mostrar outra. Ctrl+Z desfaz."
          confirmLabel="Apagar a cena"
          tone="danger"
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
            `A mesa atual, com ${plural(document.scenes.length, "cena", "cenas")}, vai ser trocada por “${replacement.title}”, com ${plural(replacement.scenes.length, "cena", "cenas")}. Não dá para desfazer: baixe uma cópia antes se quiser guardar a atual.`
          }
          confirmLabel="Trocar a mesa"
          tone="danger"
          onConfirm={() => {
            if (replacement) {
              replaceDocument(replacement);
            }
            setReplacement(null);
          }}
        />
      </div>
    </>
  );
}
