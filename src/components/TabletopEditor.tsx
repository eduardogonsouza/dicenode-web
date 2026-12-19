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
import { parseDiceExpression, formatExpression, rollDice, rollFromRecord } from "@/utils/dice/dice";
import { useArrivingRolls } from "@/hooks/characters/rolls";
import { useSession } from "@/utils/session/store";
import { activeScene, playerScene } from "@/utils/tabletop/model/document";
import {
  moveEntities,
  placeLibraryToken,
  placeLibraryTokens,
  placeObject,
  pasteEntities,
  removeEntities,
  rotateEntities,
  setEntityFlags,
  toggleTokenLabels,
  type CopiedEntity,
} from "@/utils/tabletop/model/entities";
import { addCombatants, updateInitiative } from "@/utils/tabletop/model/initiative";
import { addLibraryItems, libraryEntries } from "@/utils/tabletop/model/library";
import {
  addScene,
  clearDoors,
  clearDrawings,
  clearTemplates,
  coverFog,
  moveTemplate,
  patchScene,
  patchSceneSection,
  patchTemplate,
  removeDoor,
  removeTemplate,
  rotateTemplate,
  setTableOptions,
} from "@/utils/tabletop/model/operations";
import { deleteScene, importScene } from "@/utils/tabletop/model/scenes";
import {
  recolorDrawing,
  removeDrawing,
  removePlayerDrawings,
  rotateDrawing,
} from "@/utils/tabletop/model/drawings";
import { ClocksPanel } from "@/components/ClocksPanel";
import { SelectionActions } from "@/components/SelectionActions";
import { TableSettings } from "@/components/TableSettings";
import { polylinePoints } from "@/utils/tabletop/stage/shapes";
import { CommandPalette, type PaletteCommand } from "@/components/CommandPalette";
import { PANELS, PanelDock, type DockEntry } from "@/components/PanelDock";
import { ZoomControls } from "@/components/ZoomControls";
import { AudioPanel } from "@/components/AudioPanel";
import { DicePanel } from "@/components/DicePanel";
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
import { SceneTabs, sceneNumber } from "@/components/SceneTabs";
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
import {
  useAutoPanels,
  useButtonLabels,
  useDockLabels,
  useFollowTurn,
  usePlayerRollAlerts,
} from "@/utils/tabletop/editor/preferences";
import { usePings, useSketches } from "@/hooks/live/usePings";
import { PingMarks } from "@/components/PingMarks";
import { SketchMarks } from "@/components/SketchMarks";
import { TurnRing } from "@/components/TurnRing";
import { DoorSelection } from "@/components/DoorSelection";
import { formatTemplateMeters } from "@/components/MarkLayer";
import { TemplateSelection } from "@/components/TemplateSelection";
import { boundsOf, entityBox } from "@/utils/tabletop/stage/transform";
import { createId } from "@/utils/id";
import { plural } from "@/utils/format";
import type { RollRecord, RollRequest, RollResult } from "@/types/dice";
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
  AudioLibraryItem,
  ObjectLibraryItem,
  Point,
  ReversibleDocumentCommand,
  TabletopDocument,
  TokenEntity,
  TokenLibraryItem,
} from "@/types/tabletop";
import { playEffect, useSoundtrack } from "@/utils/tabletop/editor/audio";
import { useTriggerZones } from "@/hooks/tabletop/useTriggerZones";
import {
  DocumentFileError,
  downloadDocument,
  downloadPackage,
  downloadScene,
  readDocumentFile,
} from "@/utils/tabletop/editor/documentFiles";
import { IMAGE_ACCEPT, isImageFile, readMapFile } from "@/utils/tabletop/editor/imageFiles";
import { TableGuide } from "@/components/TableGuide";
import {
  chromeInsets,
  useCompactLayout,
  useDock,
  useWindowSize,
} from "@/utils/tabletop/editor/layout";
import { useEditorShortcuts } from "@/utils/tabletop/editor/shortcuts";
import { useEditorSnapshot } from "@/utils/tabletop/editor/store";
import { toastUndo } from "@/components/Toaster";
import { useNewCreature } from "@/hooks/tabletop/useNewCreature";
import { useSheetLinks } from "@/hooks/tabletop/useLinkedSheets";
import { linkedCharacterIds } from "@/utils/tabletop/model/linkedVitals";

const SHELL =
  "[--bar:54px] [--edge:12px] [--rail-space:82px] [--dock-card-width:300px] [--tray-space:76px] relative isolate h-dvh overflow-hidden bg-bg not-data-compact:max-xl:[--dock-card-width:270px] md:data-compact:[--dock-card-width:min(340px,calc(100vw-24px))] max-md:data-compact:[--dock-card-width:calc(100vw-24px)] data-compact:[--rail-space:var(--edge)] data-compact:[--tray-space:136px] max-md:[--bar:52px] not-data-compact:data-labels:[--rail-space:212px] not-data-compact:data-dock-labels:[--tray-width:224px] not-data-compact:data-dock-labels:[--tray-space:calc(var(--tray-width)+22px)]";
const SHELL_STAGE = "absolute inset-0";
const STAGE_DRAWING_SELECTION =
  "fill-none stroke-text [stroke-opacity:0.5] [stroke-dasharray:7_9] pointer-events-none";
const SHELL_HIDDEN_INPUT = "absolute size-px overflow-hidden [clip-path:inset(50%)]";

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
const LABELS_MIN_WIDTH = 1101;

function announceRolls(records: RollRecord[]) {
  const [only] = records;
  if (only && records.length === 1) {
    toast(`${only.characterName}: ${only.total}`, { description: only.label ?? undefined });
    return;
  }
  toast(`${records.length} rolagens novas`, {
    description: records.map((record) => `${record.characterName} ${record.total}`).join(" · "),
  });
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
  const [tool, setToolState] = useState<ToolId>("select");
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
  const [drawingId, setDrawingId] = useState<string | null>(null);
  const [doorId, setDoorId] = useState<string | null>(null);
  const [templateId, setTemplateId] = useState<string | null>(null);
  const [asPlayer, setAsPlayer] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [chosenViewport, setChosenViewport] = useState<Viewport | null>(null);
  const [rolls, setRolls] = useState<RollResult[]>([]);
  const session = useSession();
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
  const mapRef = useRef<HTMLInputElement>(null);
  const [guideOpen, setGuideOpen] = useState(false);
  const chooseMap = () => mapRef.current?.click();
  const openPlayers = () => window.open(live.playersPath, "dicenode-jogadores");
  const dock = useDock();
  const autoPanels = useAutoPanels();
  const playerRollAlerts = usePlayerRollAlerts();
  const windowSize = useWindowSize();
  const roomForLabels = windowSize.width >= LABELS_MIN_WIDTH;
  const buttonLabels = useButtonLabels() && roomForLabels;
  const dockLabels = useDockLabels() && roomForLabels;
  const compact = useCompactLayout();
  const home = useMemo(
    () =>
      fitViewport(
        windowSize.width,
        windowSize.height,
        chromeInsets(compact, buttonLabels, dockLabels),
      ),
    [windowSize.width, windowSize.height, compact, buttonLabels, dockLabels],
  );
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
    leading: live.leading,
    drags: playerMoves,
    onTokenPatch: (request, from, allowed) =>
      store.execute(playerTokenPatch(store.getSnapshot().document, request, from, allowed)),
    onDrawRequest: (request, from, allowed) =>
      store.execute(acceptPlayerStroke(store.getSnapshot().document, request, from, allowed)),
  });
  const playerMovers = useMemo(() => new Set(playerMoves.previews.keys()), [playerMoves.previews]);
  const boardScene = useMemo(() => {
    const moved =
      broadcast.settings.ownTokensMovable && scene.id === liveScene.id
        ? sceneWithPlayerMoves(scene, playerMoves.previews)
        : scene;
    return asPlayer ? playerView(moved) : moved;
  }, [broadcast.settings.ownTokensMovable, scene, liveScene.id, playerMoves.previews, asPlayer]);
  const selectedDrawing =
    drawingId && selection.length === 0
      ? scene.drawings.find((stroke) => stroke.id === drawingId)
      : undefined;
  const selectedDoor =
    doorId && selection.length === 0 && !selectedDrawing
      ? scene.doors.find((door) => door.id === doorId)
      : undefined;
  const selectedTemplate =
    templateId && selection.length === 0 && !selectedDrawing && !selectedDoor
      ? scene.templates.find((template) => template.id === templateId)
      : undefined;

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
  useArchiveMirror(store, live.target.tabletopId !== null ? account : undefined);
  const boardTokenImages = useTokenImages(
    boardScene.tokens,
    document.tokenLibrary,
    document.images,
  );
  const liveTokenImages = useTokenImages(liveScene.tokens, document.tokenLibrary, document.images);
  useSoundtrack(liveScene, document.audioLibrary, live.leading ?? true);
  function playSceneEffect(item: AudioLibraryItem) {
    void playEffect(item);
    broadcast.shareEffect(item);
  }
  useTriggerZones(liveScene, (token, zone) => {
    if (!document.options.triggerAlerts) {
      return;
    }
    toast(
      zone.label ? `${token.name}: ${zone.label}` : `${token.name} entrou numa zona de gatilho.`,
    );
    const sound = document.audioLibrary.find((item) => item.id === zone.soundId);
    if (sound) {
      playSceneEffect(sound);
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
  const clipboard = useRef<CopiedEntity[]>([]);
  const hover = useRef<Point | null>(null);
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
    setDrawingId(null);
    setDoorId(null);
    setTemplateId(null);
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
            ? addLibraryItems(latest, [copied.item as TokenLibraryItem], [], copied.images)
            : addLibraryItems(latest, [], [copied.item as ObjectLibraryItem]),
        );
      }
      return copied?.item ?? found ?? null;
    },
    [store, account],
  );

  const placeFromLibrary = useCallback(
    (drop: LibraryDrop, point: Point, count = 1, select = true) => {
      void libraryItem(drop)
        .then((item) => {
          if (!item) {
            return;
          }
          const current = store.getSnapshot().document;
          const target = activeScene(current);
          if (drop.kind === "token" && count > 1) {
            const token = item as TokenLibraryItem;
            const ids = Array.from({ length: count }, () => createId("token"));
            store.execute(
              placeLibraryTokens(current, target.id, token, point, ids, account?.tokenInit(token)),
            );
            if (select) setSelection(ids.map((id) => ({ kind: "token", id })));
            return;
          }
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
          if (select) setSelection([{ kind: drop.kind, id }]);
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
    revealPanel("initiative");
  };

  const keepRoll = (result: RollResult) =>
    setRolls((current) => [result, ...current].slice(0, MAX_ROLLS));

  const roll = (request: RollRequest) => {
    keepRoll(rollDice(request));
    revealPanel("dice");
  };

  useArrivingRolls(account?.campaignId ?? null, session?.profile.id ?? null, (records) => {
    records.forEach((record) => {
      const result = rollFromRecord(record);
      keepRoll({
        ...result,
        label: `${record.characterName} · ${result.label ?? formatExpression(result)}`,
      });
    });
    if (playerRollAlerts) {
      announceRolls(records);
    }
  });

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
      const imported = await readDocumentFile(file);
      if (imported.kind === "table") {
        setReplacement(imported.document);
        return;
      }
      edit(
        (current) => importScene(current, imported.document),
        `${imported.document.scenes[0]?.name ?? "A cena"} entrou na mesa.`,
      );
      setSelection([]);
    } catch (error) {
      toast(error instanceof DocumentFileError ? error.message : "Não deu para ler o arquivo.");
    }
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

  const drawingAction = (action: EditorAction) => {
    if (!selectedDrawing) {
      return false;
    }
    const strokeId = selectedDrawing.id;
    if (action.type === "delete") {
      edit((current) => removeDrawing(current, scene.id, strokeId), "Traço apagado.");
      setDrawingId(null);
      return true;
    }
    if (action.type === "rotate") {
      edit((current) => rotateDrawing(current, scene.id, strokeId, action.degrees));
      return true;
    }
    if (action.type === "escape") {
      setDrawingId(null);
    }
    return false;
  };

  const doorAction = (action: EditorAction) => {
    if (!selectedDoor) {
      return false;
    }
    const doorToRemove = selectedDoor.id;
    if (action.type === "delete") {
      edit((current) => removeDoor(current, scene.id, doorToRemove), "Porta apagada.");
      setDoorId(null);
      return true;
    }
    if (action.type === "escape") {
      setDoorId(null);
    }
    return false;
  };

  const templateAction = (action: EditorAction) => {
    if (!selectedTemplate) {
      return false;
    }
    const id = selectedTemplate.id;
    if (action.type === "delete") {
      edit(
        (current) => removeTemplate(current, scene.id, id),
        selectedTemplate.trigger ? "Zona de gatilho apagada." : "Área apagada.",
      );
      setTemplateId(null);
      return true;
    }
    if (
      action.type === "rotate" &&
      (selectedTemplate.shape === "cone" || selectedTemplate.shape === "line")
    ) {
      edit((current) => rotateTemplate(current, scene.id, id, action.degrees));
      return true;
    }
    if (action.type === "nudge") {
      const step = scene.grid.size;
      edit((current) =>
        moveTemplate(current, scene.id, id, { x: action.dx * step, y: action.dy * step }),
      );
      return true;
    }
    if (action.type === "escape") {
      setTemplateId(null);
    }
    return false;
  };

  const runAction = (action: EditorAction) => {
    if (drawingAction(action) || doorAction(action) || templateAction(action)) {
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
        setSelection([]);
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
      case "copy": {
        const chosen = selectedEntities();
        if (chosen.length > 0) {
          clipboard.current = chosen;
          toast(chosen.length === 1 ? "Copiado." : `${chosen.length} itens copiados.`);
        }
        return;
      }
      case "paste": {
        const copied = clipboard.current;
        const first = copied[0];
        if (!first) {
          return;
        }
        const at = hover.current ?? {
          x: first.entity.x + scene.grid.size,
          y: first.entity.y + scene.grid.size,
        };
        const ids = copied.map((item) => createId(item.kind));
        edit(
          (current) => pasteEntities(current, scene.id, copied, at, ids),
          copied.length === 1 ? "Colado." : `${copied.length} itens colados.`,
        );
        setSelection(copied.map((item, index) => ({ kind: item.kind, id: ids[index] ?? "" })));
        return;
      }
      case "palette":
      case "find":
        setPaletteOpen(true);
        return;
      case "playerView":
        setAsPlayer((current) => !current);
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

  const goLive = () => {
    store.navigate((current) => ({
      ...current,
      playerSceneId: current.activeSceneId,
      shownToPlayers: true,
    }));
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
    clearDoors: () => edit((current) => clearDoors(current, scene.id)),
    clearTemplates: () => {
      setTemplateId(null);
      edit((current) => clearTemplates(current, scene.id), "Áreas apagadas.");
    },
  };

  const exportExtras: MenuExtra[] = [
    {
      label: "Baixar a mesa com os sons",
      run: () =>
        void downloadPackage(store.getSnapshot().document).catch(() =>
          toast("Não deu para baixar a mesa com os sons. Tente de novo."),
        ),
    },
    {
      label: "Baixar uma cópia desta cena",
      run: () => downloadScene(store.getSnapshot().document, scene.id),
    },
  ];

  const menu = {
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
    { id: "live", group: "Cena", label: "Pôr esta cena no ar", run: goLive },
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

  const queryCommands = (query: string): PaletteCommand[] => {
    const expression = parseDiceExpression(query);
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
    {
      id: "clocks",
      ...PANELS.clocks,
      content: (
        <ClocksPanel
          clocks={document.clocks}
          resources={document.resources}
          worldHour={document.worldHour}
          edit={edit}
        />
      ),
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
          playEffect={playSceneEffect}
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
            status={broadcast.status}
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
              />
            ),
          },
        ]
      : []),
  ];

  return (
    <div
      className={SHELL}
      data-blocked={banner ? "" : undefined}
      data-compact={compact ? "" : undefined}
      data-dock-open={dock.anyOpen ? "" : undefined}
      data-labels={buttonLabels || undefined}
      data-dock-labels={dockLabels || undefined}
    >
      <TopBar
        liveName={document.shownToPlayers ? liveScene.name : null}
        onReturnLive={() => selectScene(liveScene.id)}
        title={document.title}
        trail={trail}
        saveStatus={saveStatus}
        cloud={cloud}
        canUndo={canUndo}
        canRedo={canRedo}
        activeIsLive={document.shownToPlayers && scene.id === liveScene.id}
        waiting={!document.shownToPlayers}
        screens={broadcast.players.length}
        onUndo={store.undo}
        onRedo={store.redo}
        onGoLive={goLive}
        onSettings={() => setSettingsOpen(true)}
        onGuide={() => setGuideOpen(true)}
        menu={menu}
      />
      <ToolRail
        tool={tool}
        named={buttonLabels}
        onToolChange={pickTool}
        onCustomize={() => setSettingsOpen(true)}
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
              owners={live.owners}
              links={links}
              creatureLinks={creatureLinks}
              imageOf={(entry) => tokenImageData(document, entry)}
              renderVariants={(entry) => (
                <TokenVariantsSection
                  token={entry}
                  document={document}
                  sceneId={scene.id}
                  edit={edit}
                  account={account}
                  cloud={live.target.tabletopId !== null}
                />
              )}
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
        />
      )}
      <ZoomControls zoom={viewport.zoom} onAction={runAction} />
      <main className={SHELL_STAGE}>
        {banner}
        <SceneTabs
          scenes={document.scenes}
          activeSceneId={scene.id}
          liveSceneId={document.shownToPlayers ? liveScene.id : null}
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
            tokenImages={boardTokenImages}
            glidingTokens={playerMovers}
            audience={asPlayer ? "players" : "master"}
            display={document.options}
            onViewportChange={changeViewport}
            onSelect={(refs) => {
              setDrawingId(null);
              setDoorId(null);
              setTemplateId(null);
              setSelection(refs);
            }}
            onSelectDrawing={(strokeId) => {
              setSelection([]);
              setDoorId(null);
              setTemplateId(null);
              setDrawingId(strokeId);
            }}
            selectedDoorId={selectedDoor?.id ?? null}
            onSelectDoor={(id) => {
              setSelection([]);
              setDrawingId(null);
              setTemplateId(null);
              setDoorId(id);
            }}
            selectedTemplateId={selectedTemplate?.id ?? null}
            onSelectTemplate={(id) => {
              setSelection([]);
              setDrawingId(null);
              setDoorId(null);
              setTemplateId(id);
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
            onHover={(point) => {
              hover.current = point;
            }}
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
                    className={STAGE_DRAWING_SELECTION}
                    points={polylinePoints(selectedDrawing.points)}
                    strokeWidth={selectedDrawing.size + 14}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}
                {selectedDoor && <DoorSelection door={selectedDoor} handle={scene.grid.size / 5} />}
                {selectedTemplate && (
                  <TemplateSelection template={selectedTemplate} zoom={viewport.zoom} />
                )}
                {turnToken && <TurnRing token={turnToken} />}
                <SketchMarks sketches={sketches} />
                <PingMarks pings={pings} />
              </>
            }
            selectionActions={
              hasSelection &&
              !asPlayer && (
                <SelectionActions
                  entities={selectedEntities().map(({ entity }) => entity)}
                  sheetId={selectedToken?.characterId ?? undefined}
                  onAction={runAction}
                  onOpenSheet={openSheet}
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
                sounds={document.audioLibrary
                  .filter((item) => item.kind === "sfx")
                  .map((item) => ({ value: item.id, label: item.name }))}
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
                    trigger: selectedTemplate.trigger === true,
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
      <PanelDock entries={panels} named={dockLabels} isOpen={dock.isOpen} onToggle={dock.toggle} />
      <input
        ref={importRef}
        type="file"
        accept="application/json,.json,.dicenode"
        className={SHELL_HIDDEN_INPUT}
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
        className={SHELL_HIDDEN_INPUT}
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          void dropFiles([...(event.currentTarget.files ?? [])]);
          event.currentTarget.value = "";
        }}
      />
      <ShortcutsDialog open={helpOpen} onOpenChange={setHelpOpen} />
      <TableGuide
        open={guideOpen}
        onOpenChange={setGuideOpen}
        waiting={!document.shownToPlayers}
        onChooseMap={chooseMap}
        onPlaceToken={() => setTool("token")}
        onFog={() => setTool("fog")}
        onOpenPlayers={openPlayers}
        onGoLive={goLive}
        onShortcuts={() => setHelpOpen(true)}
      />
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
        description="Esta cena está no ar. Os jogadores passam a ver outra cena assim que ela sumir. Ctrl+Z desfaz."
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
  );
}
