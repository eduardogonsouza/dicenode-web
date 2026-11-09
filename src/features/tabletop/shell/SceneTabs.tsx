import { Tabs } from "@base-ui/react/tabs";
import { Plus } from "lucide-react";
import type { ReactNode } from "react";
import type { TabletopScene } from "@/types/tabletop";
import styles from "./SceneTabs.module.css";

interface SceneTabsProps {
  scenes: TabletopScene[];
  activeSceneId: string;
  liveSceneId: string;
  onSelect: (sceneId: string) => void;
  onAdd: () => void;
  children: ReactNode;
}

export function sceneNumber(scenes: TabletopScene[], sceneId: string) {
  return String(scenes.findIndex((scene) => scene.id === sceneId) + 1).padStart(2, "0");
}

export function SceneTabs({
  scenes,
  activeSceneId,
  liveSceneId,
  onSelect,
  onAdd,
  children,
}: SceneTabsProps) {
  return (
    <Tabs.Root
      className={styles.desk}
      value={activeSceneId}
      onValueChange={(value) => onSelect(String(value))}
    >
      <div className={styles.strip}>
        <Tabs.List className={styles.list} aria-label="Cenas">
          {scenes.map((scene) => {
            const live = scene.id === liveSceneId;
            return (
              <Tabs.Tab
                key={scene.id}
                value={scene.id}
                className={styles.tab}
                data-live={live || undefined}
              >
                <span className={styles.number}>{sceneNumber(scenes, scene.id)}</span>
                <span className={styles.name} title={scene.name}>
                  {scene.name}
                </span>
                {live && <span className={styles.liveMark}>no ar</span>}
              </Tabs.Tab>
            );
          })}
        </Tabs.List>
        <button type="button" className={styles.add} onClick={onAdd}>
          <Plus aria-hidden="true" strokeWidth={1.8} />
          Nova cena
        </button>
      </div>
      <Tabs.Panel value={activeSceneId} className={styles.panel}>
        {children}
      </Tabs.Panel>
    </Tabs.Root>
  );
}
