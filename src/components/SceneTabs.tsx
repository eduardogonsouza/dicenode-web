import { Tabs } from "@base-ui/react/tabs";
import { IconPlus } from "@tabler/icons-react";
import { useState, type KeyboardEvent, type ReactNode } from "react";
import { Button } from "@/components/Button";
import { Cabinet, CabinetDrawer, CabinetTrigger } from "@/components/Cabinet";
import { OptionsMenu } from "@/components/OptionsMenu";
import { useMediaQuery } from "@/hooks/browser";
import { isConfirmingEnter } from "@/utils/keys";
import type { TabletopScene } from "@/types/tabletop";
import styles from "@/styles/tabletop.module.scss";

interface SceneTabsProps {
  scenes: TabletopScene[];
  activeSceneId: string;
  liveSceneId: string | null;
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

function LiveMark() {
  return <span className={`${styles.sceneTabsLiveMark} shrink-0 whitespace-nowrap`}>no ar</span>;
}

interface ScenePickerProps {
  scenes: TabletopScene[];
  active: TabletopScene;
  liveSceneId: string | null;
  onSelect: (sceneId: string) => void;
  onAdd: () => void;
  onRename: () => void;
  onDelete: (sceneId: string) => void;
}

function ScenePicker({
  scenes,
  active,
  liveSceneId,
  onSelect,
  onAdd,
  onRename,
  onDelete,
}: ScenePickerProps) {
  const [open, setOpen] = useState(false);
  const run = (action: () => void) => () => {
    setOpen(false);
    action();
  };
  return (
    <>
      <div className="min-w-0 flex-1 [&>button]:h-11 [&>button]:min-h-11 [&>button]:py-0 [&_button>span:first-child]:min-w-0 [&_button>span:first-child>span:first-child]:truncate">
        <CabinetTrigger
          label={`${sceneNumber(scenes, active.id)} ${active.name}`}
          mark={active.id === liveSceneId && <LiveMark />}
          hint="Cenas"
          onOpen={() => setOpen(true)}
        />
      </div>
      <Cabinet open={open} onOpenChange={setOpen} title="Cenas">
        {scenes.map((scene) => (
          <CabinetDrawer
            key={scene.id}
            label={`${sceneNumber(scenes, scene.id)} ${scene.name}`}
            mark={scene.id === liveSceneId && <LiveMark />}
            current={scene.id === active.id}
            onSelect={run(() => onSelect(scene.id))}
          />
        ))}
        <div className="col-span-full mt-2 grid gap-2">
          <Button tone="primary" onClick={run(onAdd)}>
            <IconPlus aria-hidden="true" />
            Nova cena
          </Button>
          <Button onClick={run(onRename)}>Renomear {active.name}</Button>
          {scenes.length > 1 && (
            <Button tone="danger" onClick={run(() => onDelete(active.id))}>
              Apagar {active.name}
            </Button>
          )}
        </div>
      </Cabinet>
    </>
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
  const narrow = useMediaQuery("(max-width: 760px)");
  const active = scenes.find((scene) => scene.id === activeSceneId);

  const startRenaming = (sceneId: string) => {
    onSelect(sceneId);
    setRenaming(true);
  };

  if (narrow && active) {
    return (
      <Tabs.Root className={styles.sceneTabsDesk} value={activeSceneId}>
        <div
          className={`${styles.sceneTabsStrip} top-[calc(var(--bar)+8px)] items-center`}
          data-renaming={renaming || undefined}
        >
          {renaming ? (
            <SceneNameField
              name={active.name}
              onCommit={(name) => onRename(active.id, name)}
              onClose={() => setRenaming(false)}
            />
          ) : (
            <ScenePicker
              scenes={scenes}
              active={active}
              liveSceneId={liveSceneId}
              onSelect={onSelect}
              onAdd={onAdd}
              onRename={() => setRenaming(true)}
              onDelete={onDelete}
            />
          )}
        </div>
        <Tabs.Panel value={activeSceneId} className={styles.sceneTabsPanel}>
          {children}
        </Tabs.Panel>
      </Tabs.Root>
    );
  }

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
                {live && <LiveMark />}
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
            <OptionsMenu
              label={`Opções de ${active.name}`}
              triggerClassName={styles.sceneTabsAction}
              options={[
                { label: "Renomear", onSelect: () => setRenaming(true) },
                ...(scenes.length > 1
                  ? [{ label: "Apagar cena", onSelect: () => onDelete(active.id), danger: true }]
                  : []),
              ]}
            />
          </span>
        )}
        <button
          type="button"
          className={`${styles.sceneTabsAdd} max-md:px-2.5 max-md:text-[0px] max-md:gap-0 max-md:[&_svg]:size-4`}
          onClick={onAdd}
        >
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
