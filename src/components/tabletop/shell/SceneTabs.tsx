import { Tabs } from "@base-ui/react/tabs";
import { IconPencil, IconPlus, IconX } from "@tabler/icons-react";
import { useState, type KeyboardEvent, type ReactNode } from "react";
import { isConfirmingEnter } from "@/utils/keys";
import type { TabletopScene } from "@/types/tabletop";
import styles from "@/styles/tabletop.module.scss";

interface SceneTabsProps {
  scenes: TabletopScene[];
  activeSceneId: string;
  liveSceneId: string;
  onSelect: (sceneId: string) => void;
  onAdd: () => void;
  onRename: (sceneId: string, name: string) => void;
  onDelete: (sceneId: string) => void;
  children: ReactNode;
}

interface SceneNameFieldProps {
  name: string;
  onCommit: (name: string) => void;
  onClose: () => void;
}

export function sceneNumber(scenes: TabletopScene[], sceneId: string) {
  return String(scenes.findIndex((scene) => scene.id === sceneId) + 1).padStart(2, "0");
}

function SceneNameField({ name, onCommit, onClose }: SceneNameFieldProps) {
  const handleKey = (event: KeyboardEvent<HTMLInputElement>) => {
    event.stopPropagation();
    if (event.key === "Escape") {
      event.currentTarget.value = name;
      event.currentTarget.blur();
    } else if (isConfirmingEnter(event)) {
      event.currentTarget.blur();
    }
  };

  return (
    <input
      ref={(node) => node?.select()}
      className={styles.sceneTabsRename}
      aria-label="Nome da cena"
      defaultValue={name}
      size={Math.max(name.length, 6)}
      onKeyDown={handleKey}
      onBlur={(event) => {
        const next = event.currentTarget.value.trim();
        if (next && next !== name) {
          onCommit(next);
        }
        onClose();
      }}
    />
  );
}

export function SceneTabs({
  scenes,
  activeSceneId,
  liveSceneId,
  onSelect,
  onAdd,
  onRename,
  onDelete,
  children,
}: SceneTabsProps) {
  const [renaming, setRenaming] = useState(false);
  const active = scenes.find((scene) => scene.id === activeSceneId);

  const startRenaming = (sceneId: string) => {
    onSelect(sceneId);
    setRenaming(true);
  };

  return (
    <Tabs.Root
      className={styles.sceneTabsDesk}
      value={activeSceneId}
      onValueChange={(value) => onSelect(String(value))}
    >
      <div className={styles.sceneTabsStrip} data-renaming={renaming || undefined}>
        <Tabs.List className={styles.sceneTabsList} aria-label="Cenas">
          {scenes.map((scene) => {
            const live = scene.id === liveSceneId;
            return (
              <Tabs.Tab
                key={scene.id}
                value={scene.id}
                className={styles.sceneTabsTab}
                data-live={live || undefined}
                data-removable={scenes.length > 1 || undefined}
                onDoubleClick={() => startRenaming(scene.id)}
                onKeyDown={(event) => {
                  if (event.key === "F2") {
                    startRenaming(scene.id);
                  }
                }}
              >
                <span className={styles.sceneTabsNumber}>{sceneNumber(scenes, scene.id)}</span>
                <span className={styles.sceneTabsName} title={scene.name}>
                  {scene.name}
                </span>
                {live && <span className={styles.sceneTabsLiveMark}>no ar</span>}
              </Tabs.Tab>
            );
          })}
        </Tabs.List>
        {active && renaming && (
          <SceneNameField
            name={active.name}
            onCommit={(name) => onRename(active.id, name)}
            onClose={() => setRenaming(false)}
          />
        )}
        {active && !renaming && (
          <span className={styles.sceneTabsActions}>
            <button
              type="button"
              className={styles.sceneTabsAction}
              aria-label={`Renomear ${active.name}`}
              title="Renomear (F2 ou dois cliques)"
              onClick={() => setRenaming(true)}
            >
              <IconPencil aria-hidden="true" stroke={1.8} />
            </button>
            {scenes.length > 1 && (
              <button
                type="button"
                className={styles.sceneTabsAction}
                aria-label={`Apagar ${active.name}`}
                title="Apagar cena"
                onClick={() => onDelete(active.id)}
              >
                <IconX aria-hidden="true" stroke={1.8} />
              </button>
            )}
          </span>
        )}
        <button type="button" className={styles.sceneTabsAdd} onClick={onAdd}>
          <IconPlus aria-hidden="true" stroke={1.8} />
          Nova cena
        </button>
      </div>
      <Tabs.Panel value={activeSceneId} className={styles.sceneTabsPanel}>
        {children}
      </Tabs.Panel>
    </Tabs.Root>
  );
}
