import { IdCard, ListOrdered, Tv } from "lucide-react";
import { useCallback, useMemo, useState, type SetStateAction } from "react";
import { WORLD_HEIGHT, WORLD_WIDTH } from "@/features/tabletop/model/limits";
import { activeScene, playerScene } from "@/features/tabletop/model/document";
import {
  addScene,
  clearDoors,
  clearDrawings,
  coverFog,
  moveToken,
  removeToken,
} from "@/features/tabletop/model/operations";
import { DockPanel } from "@/features/tabletop/shell/DockPanel";
import { InitiativeList } from "@/features/tabletop/shell/InitiativeList";
import { PlayerMonitor } from "@/features/tabletop/shell/PlayerMonitor";
import { SceneTabs, sceneNumber } from "@/features/tabletop/shell/SceneTabs";
import { TokenSheet } from "@/features/tabletop/shell/TokenSheet";
import {
  DEFAULT_TOOL_SETTINGS,
  ToolOptions,
  type SceneActions,
} from "@/features/tabletop/shell/ToolOptions";
import { ToolRail } from "@/features/tabletop/shell/ToolRail";
import { TopBar } from "@/features/tabletop/shell/TopBar";
import { Board } from "@/features/tabletop/stage/Board";
import { fitViewport, zoomAt } from "@/features/tabletop/stage/viewport";
import { clamp } from "@/lib/schema";
import type {
  EditorAction,
  EditorStore,
  SaveStatus,
  ToolId,
  ToolSettings,
  Viewport,
} from "@/types/editor";
import type { ReversibleDocumentCommand, TabletopDocument } from "@/types/tabletop";
import { chromeInsets, useCompactLayout, useDock, useWindowSize } from "./layout";
import { useEditorShortcuts } from "./shortcuts";
import { useEditorSnapshot } from "./store";
import styles from "@/features/tabletop/shell/Shell.module.css";

interface TabletopEditorProps {
  store: EditorStore;
  saveStatus: SaveStatus;
  subtitle: string;
}

type DocumentEdit = (document: TabletopDocument) => ReversibleDocumentCommand | null;

export function TabletopEditor({ store, saveStatus, subtitle }: TabletopEditorProps) {
  const { document, canUndo, canRedo } = useEditorSnapshot(store);
  const [tool, setTool] = useState<ToolId>("select");
  const [settings, setSettings] = useState<ToolSettings>(DEFAULT_TOOL_SETTINGS);
  const [selectedTokenId, setSelectedTokenId] = useState<string | null>(null);
  const [chosenViewport, setChosenViewport] = useState<Viewport | null>(null);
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
  const tokenIndex = scene.tokens.findIndex((token) => token.id === selectedTokenId);
  const selectedToken = scene.tokens[tokenIndex];

  const changeViewport = useCallback(
    (update: SetStateAction<Viewport>) =>
      setChosenViewport((current) =>
        typeof update === "function" ? update(current ?? home) : update,
      ),
    [home],
  );

  const edit = useCallback(
    (build: DocumentEdit) => store.execute(build(store.getSnapshot().document)),
    [store],
  );

  const runAction = (action: EditorAction) => {
    switch (action.type) {
      case "tool":
        setTool(action.tool);
        return;
      case "undo":
        store.undo();
        return;
      case "redo":
        store.redo();
        return;
      case "escape":
        setSelectedTokenId(null);
        return;
      case "zoom":
        changeViewport((current) => zoomAt(current, current, action.factor));
        return;
      case "resetView":
        setChosenViewport(null);
        return;
      case "delete":
        if (selectedToken) {
          edit((current) => removeToken(current, scene.id, selectedToken.id));
          setSelectedTokenId(null);
        }
        return;
      case "nudge":
        if (selectedToken && !selectedToken.locked) {
          const step = scene.grid.size;
          const point = {
            x: clamp(selectedToken.x + action.dx * step, 0, WORLD_WIDTH),
            y: clamp(selectedToken.y + action.dy * step, 0, WORLD_HEIGHT),
          };
          edit((current) => moveToken(current, scene.id, selectedToken.id, point));
        }
        return;
    }
  };
  useEditorShortcuts(runAction);

  const selectScene = (sceneId: string) => {
    store.navigate((current) => ({
      ...current,
      activeSceneId: sceneId,
      playerSceneId: current.playerSceneId ?? current.activeSceneId,
    }));
    setSelectedTokenId(null);
  };

  const createScene = () => {
    edit((current) => addScene(current).command);
    setSelectedTokenId(null);
  };

  const goLive = () =>
    store.navigate((current) => ({ ...current, playerSceneId: current.activeSceneId }));

  const sceneActions: SceneActions = {
    coverFog: (hidden) => edit((current) => coverFog(current, scene.id, hidden)),
    clearDrawings: () => edit((current) => clearDrawings(current, scene.id)),
    clearDoors: () => edit((current) => clearDoors(current, scene.id)),
  };

  return (
    <div className={styles.shell}>
      <TopBar
        title={document.title}
        subtitle={subtitle}
        saveStatus={saveStatus}
        canUndo={canUndo}
        canRedo={canRedo}
        activeIsLive={scene.id === liveScene.id}
        onUndo={store.undo}
        onRedo={store.redo}
        onGoLive={goLive}
      />
      <ToolRail tool={tool} onToolChange={setTool} />
      <main className={styles.stage}>
        <SceneTabs
          scenes={document.scenes}
          activeSceneId={scene.id}
          liveSceneId={liveScene.id}
          onSelect={selectScene}
          onAdd={createScene}
        >
          <Board
            scene={scene}
            live={scene.id === liveScene.id}
            tool={tool}
            settings={settings}
            viewport={viewport}
            selectedTokenId={selectedTokenId}
            onViewportChange={changeViewport}
            onSelectToken={setSelectedTokenId}
            onEdit={edit}
            onGoLive={goLive}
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
      <aside className={styles.dock} aria-label="Painéis da mesa">
        <DockPanel
          label="Ficha do token"
          icon={IdCard}
          open={dock.isOpen("token")}
          onToggle={() => dock.toggle("token")}
        >
          <TokenSheet
            token={selectedToken}
            sceneHasTokens={scene.tokens.length > 0}
            number={tokenIndex + 1}
            cellSize={scene.grid.size}
          />
        </DockPanel>
        <DockPanel
          label="Ordem de ação"
          icon={ListOrdered}
          open={dock.isOpen("initiative")}
          onToggle={() => dock.toggle("initiative")}
        >
          <InitiativeList initiative={document.initiative} />
        </DockPanel>
        <DockPanel
          label="Jogadores veem"
          icon={Tv}
          open={dock.isOpen("monitor")}
          onToggle={() => dock.toggle("monitor")}
        >
          <PlayerMonitor scene={liveScene} number={sceneNumber(document.scenes, liveScene.id)} />
        </DockPanel>
      </aside>
    </div>
  );
}
