import { useCallback, useState } from "react";
import {
  DEMO_CAMPAIGN,
  DEMO_MANSION_SCENE_ID,
  DEMO_SELECTED_TOKEN_ID,
  createDemoDocument,
} from "@/features/tabletop/demo/demoTable";
import { MansionPlan } from "@/features/tabletop/demo/MansionPlan";
import { activeScene, createBlankScene, playerScene } from "@/features/tabletop/model/document";
import { Board } from "@/features/tabletop/stage/Board";
import type { ToolId } from "@/types/editor";
import type { TabletopScene } from "@/types/tabletop";
import { InitiativeList } from "./InitiativeList";
import { PlayerMonitor } from "./PlayerMonitor";
import { SceneTabs, sceneNumber } from "./SceneTabs";
import { TokenSheet } from "./TokenSheet";
import { ToolRail } from "./ToolRail";
import { TopBar } from "./TopBar";
import { useShortcuts } from "./useShortcuts";
import styles from "./Shell.module.css";

function planFor(scene: TabletopScene) {
  return scene.id === DEMO_MANSION_SCENE_ID ? <MansionPlan /> : undefined;
}

export function TabletopShell() {
  const [table, setTable] = useState(createDemoDocument);
  const [tool, setTool] = useState<ToolId>("select");
  const [selectedTokenId, setSelectedTokenId] = useState<string | null>(DEMO_SELECTED_TOKEN_ID);

  const scene = activeScene(table);
  const liveScene = playerScene(table);
  const tokenIndex = scene.tokens.findIndex((token) => token.id === selectedTokenId);

  const clearSelection = useCallback(() => setSelectedTokenId(null), []);
  useShortcuts(setTool, clearSelection);

  const selectScene = (sceneId: string) => {
    setTable((current) => ({ ...current, activeSceneId: sceneId }));
    setSelectedTokenId(null);
  };

  const addScene = () => {
    const created = createBlankScene(`Cena ${table.scenes.length + 1}`);
    setTable((current) => ({
      ...current,
      scenes: [...current.scenes, created],
      activeSceneId: created.id,
    }));
    setSelectedTokenId(null);
  };

  const goLive = () =>
    setTable((current) => ({ ...current, playerSceneId: current.activeSceneId }));

  return (
    <div className={styles.shell}>
      <TopBar
        title={table.title}
        campaign={DEMO_CAMPAIGN}
        activeIsLive={scene.id === liveScene.id}
        onGoLive={goLive}
      />
      <ToolRail tool={tool} onToolChange={setTool} />
      <main className={styles.stage}>
        <SceneTabs
          scenes={table.scenes}
          activeSceneId={scene.id}
          liveSceneId={liveScene.id}
          onSelect={selectScene}
          onAdd={addScene}
        >
          <Board
            scene={scene}
            live={scene.id === liveScene.id}
            tool={tool}
            plan={planFor(scene)}
            selectedTokenId={selectedTokenId}
            onSelectToken={setSelectedTokenId}
            onGoLive={goLive}
          />
        </SceneTabs>
      </main>
      <aside className={styles.side} aria-label="Painel da cena">
        <TokenSheet
          token={scene.tokens[tokenIndex]}
          sceneHasTokens={scene.tokens.length > 0}
          number={tokenIndex + 1}
          cellSize={scene.grid.size}
        />
        <InitiativeList initiative={table.initiative} />
        <PlayerMonitor
          scene={liveScene}
          number={sceneNumber(table.scenes, liveScene.id)}
          plan={planFor(liveScene)}
        />
      </aside>
    </div>
  );
}
