import { Tabs } from "@base-ui/react/tabs";
import { IconChevronDown, IconChevronRight, IconPlus } from "@tabler/icons-react";
import { Fragment, useState, type KeyboardEvent, type ReactNode, type ComponentProps } from "react";
import { z } from "zod";
import { Button } from "@/components/Button";
import { Cabinet, CabinetDrawer, CabinetTrigger } from "@/components/Cabinet";
import { OptionsMenu } from "@/components/OptionsMenu";
import { SceneFolderDialog } from "@/components/SceneFolderDialog";
import { ScenePreview, type SceneLibrary } from "@/components/ScenePreview";
import { useMediaQuery } from "@/hooks/browser";
import { isConfirmingEnter } from "@/utils/keys";
import { readStored, writeStored } from "@/utils/storage";
import { groupScenes } from "@/utils/tabletop/model/scenes";
import type { TabletopScene } from "@/types/tabletop";

const COLLAPSED_KEY = "dicenode-scene-folders";
const collapsedSchema = z.array(z.string());

interface SceneTabsProps {
  scenes: TabletopScene[];
  library: SceneLibrary;
  onMoveToFolder: (sceneId: string, folder: string) => void;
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
      className="flex-none self-center min-w-0 mr-2 py-1 px-1.5 [font:600_var(--text-sm)/1.2_var(--font-sans)] text-text bg-bg border border-line-strong rounded-sm outline-offset-1 focus-visible:[outline:2px_solid_var(--brand)]"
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
  return (
    <span className="inline-flex items-center gap-[5px] ml-1 py-0.5 px-[7px] [font:600_var(--text-xs)/1.2_var(--font-sans)] text-(--on-live) bg-live rounded-full before:size-[7px] before:rounded-full before:bg-current shrink-0 whitespace-nowrap">
      no ar
    </span>
  );
}

interface ScenePickerProps {
  scenes: TabletopScene[];
  active: TabletopScene;
  liveSceneId: string | null;
  onSelect: (sceneId: string) => void;
  onAdd: () => void;
  onRename: () => void;
  onMove: () => void;
  onDelete: (sceneId: string) => void;
}

function ScenePicker({
  scenes,
  active,
  liveSceneId,
  onSelect,
  onAdd,
  onRename,
  onMove,
  onDelete,
}: ScenePickerProps) {
  const [open, setOpen] = useState(false);
  const run = (action: () => void) => () => {
    setOpen(false);
    action();
  };
  const drawer = (scene: TabletopScene) => (
    <CabinetDrawer
      key={scene.id}
      label={`${sceneNumber(scenes, scene.id)} ${scene.name}`}
      mark={scene.id === liveSceneId && <LiveMark />}
      current={scene.id === active.id}
      onSelect={run(() => onSelect(scene.id))}
    />
  );
  const groups = groupScenes(scenes);
  const folders = groups.filter((group) => group.folder);
  const loose = groups.filter((group) => !group.folder).flatMap((group) => group.scenes);
  return (
    <>
      <div
        data-scene-picker=""
        className="min-w-0 flex-1 [&>[aria-haspopup=dialog]]:h-11 [&>[aria-haspopup=dialog]]:min-h-11 [&>[aria-haspopup=dialog]]:py-0 [&_[aria-haspopup=dialog]>span:first-child]:min-w-0 [&_[aria-haspopup=dialog]>span:first-child>span:first-child]:truncate"
      >
        <CabinetTrigger label={active.name} hint="Cenas" onOpen={() => setOpen(true)} />
      </div>
      <Cabinet open={open} onOpenChange={setOpen} title="Cenas">
        {folders.map((group) => (
          <Fragment key={group.folder}>
            <h3 className="col-span-full m-0 mt-2 [font:600_var(--text-sm)/1.2_var(--font-sans)] text-muted">
              {group.folder}
            </h3>
            {group.scenes.map(drawer)}
          </Fragment>
        ))}
        {folders.length > 0 && loose.length > 0 && (
          <h3 className="col-span-full m-0 mt-2 [font:600_var(--text-sm)/1.2_var(--font-sans)] text-muted">
            Sem pasta
          </h3>
        )}
        {loose.map(drawer)}
        <div className="col-span-full mt-2 grid gap-2">
          <Button tone="primary" onClick={run(onAdd)}>
            <IconPlus aria-hidden="true" />
            Nova cena
          </Button>
          <Button onClick={run(onRename)}>Renomear {active.name}</Button>
          <Button onClick={run(onMove)}>Mover para pasta…</Button>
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
  library,
  activeSceneId,
  liveSceneId,
  onSelect,
  onAdd,
  onRename,
  onMoveToFolder,
  onDelete,
  children,
}: SceneTabsProps) {
  const [renaming, setRenaming] = useState(false);
  const [moving, setMoving] = useState(false);
  const [collapsed, setCollapsed] = useState(
    () => readStored(COLLAPSED_KEY, collapsedSchema) ?? [],
  );
  const narrow = useMediaQuery("(max-width: 760px)");
  const active = scenes.find((scene) => scene.id === activeSceneId);
  const groups = groupScenes(scenes);

  const toggleFolder = (folder: string) => {
    const next = collapsed.includes(folder)
      ? collapsed.filter((entry) => entry !== folder)
      : [...collapsed, folder];
    setCollapsed(next);
    writeStored(COLLAPSED_KEY, next);
  };

  const folderDialog = moving && active && (
    <SceneFolderDialog
      scene={active}
      folders={groups.flatMap((group) => group.folder ?? [])}
      onMove={(folder) => onMoveToFolder(active.id, folder)}
      onClose={() => setMoving(false)}
    />
  );

  const startRenaming = (sceneId: string) => {
    onSelect(sceneId);
    setRenaming(true);
  };

  if (narrow && active) {
    return (
      <Tabs.Root className="absolute inset-0" value={activeSceneId}>
        <TabsStrip data-narrow>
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
              onMove={() => setMoving(true)}
              onDelete={onDelete}
            />
          )}
        </TabsStrip>
        {folderDialog}
        <Tabs.Panel value={activeSceneId} className="absolute inset-0 outline-none">
          {children}
        </Tabs.Panel>
      </Tabs.Root>
    );
  }

  const tab = (scene: TabletopScene) => {
    const live = scene.id === liveSceneId;
    const current = scene.id === activeSceneId;
    return (
      <div
        key={scene.id}
        role="presentation"
        className="relative flex-none flex items-stretch overflow-hidden text-text bg-surface border border-line-strong rounded-md shadow-md [transition:background-color_var(--duration-state)_var(--ease-out)] not-data-current:hover:bg-hover not-data-current:hover:border-muted data-current:bg-[color-mix(in_srgb,var(--brand)_18%,var(--bg))] data-current:border-brand data-current:shadow-[inset_0_0_0_1px_var(--brand)] data-live:after:absolute data-live:after:inset-x-0 data-live:after:bottom-0 data-live:after:h-[3px] data-live:after:bg-live data-live:after:origin-left data-live:after:animate-scene-live"
        data-current={current || undefined}
        data-live={live || undefined}
      >
        <Tabs.Tab
          value={scene.id}
          className="flex items-center gap-2 min-h-11 py-1 pl-1 pr-3 [font:600_var(--text-sm)/1.2_var(--font-sans)] whitespace-nowrap text-text bg-transparent border-0 cursor-pointer data-active:pr-1.5 focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-[-2px]"
          onDoubleClick={() => startRenaming(scene.id)}
          onKeyDown={(event) => {
            if (event.key === "F2") {
              startRenaming(scene.id);
            }
          }}
        >
          <ScenePreview
            scene={scene}
            library={library}
            className="flex-none w-16 h-9 border border-line rounded-sm"
          />
          <span className="[font:400_var(--text-md)/1_var(--font-stencil)] tracking-normal">
            {sceneNumber(scenes, scene.id)}
          </span>
          {!(current && renaming) && (
            <span className="max-w-[18ch] truncate" title={scene.name}>
              {scene.name}
            </span>
          )}
          {live && <LiveMark />}
        </Tabs.Tab>
        {current && renaming && (
          <SceneNameField
            name={scene.name}
            onCommit={(name) => onRename(scene.id, name)}
            onClose={() => setRenaming(false)}
          />
        )}
        {current && !renaming && (
          <OptionsMenu
            label={`Opções de ${scene.name}`}
            triggerClassName="grid flex-none place-items-center w-8 pointer-coarse:w-11 p-0 text-text bg-transparent border-0 cursor-pointer hover:bg-current/16 focus-visible:outline-offset-[-2px] focus-visible:[outline:2px_solid_var(--brand)] [&_svg]:size-4"
            options={[
              { label: "Renomear", onSelect: () => setRenaming(true) },
              { label: "Mover para pasta…", onSelect: () => setMoving(true) },
              ...(scenes.length > 1
                ? [{ label: "Apagar cena", onSelect: () => onDelete(scene.id), danger: true }]
                : []),
            ]}
          />
        )}
      </div>
    );
  };

  const folderGroup = (folder: string, members: TabletopScene[]) => {
    const closed = collapsed.includes(folder);
    const Chevron = closed ? IconChevronRight : IconChevronDown;
    const hidesLive =
      closed && liveSceneId !== activeSceneId && members.some((scene) => scene.id === liveSceneId);
    return (
      <div
        key={folder}
        role="presentation"
        className="flex-none flex items-start gap-1 pr-2 border-r border-line-strong"
      >
        <button
          type="button"
          className="flex-none inline-flex items-center gap-1.5 min-h-[46px] px-3 [font:600_var(--text-sm)/1.2_var(--font-sans)] whitespace-nowrap text-text bg-bg border border-line-strong rounded-md [transition:background-color_var(--duration-state)_var(--ease-out)] hover:bg-hover hover:border-muted focus-visible:outline-offset-[-4px] [&_svg]:size-3.5"
          aria-expanded={!closed}
          onClick={() => toggleFolder(folder)}
        >
          <Chevron aria-hidden="true" />
          <span className="max-w-[22ch] truncate">{folder}</span>
          <span className="text-muted tabular-nums">{members.length}</span>
          {hidesLive && <LiveMark />}
        </button>
        {members.filter((scene) => !closed || scene.id === activeSceneId).map(tab)}
      </div>
    );
  };

  return (
    <Tabs.Root
      className="absolute inset-0"
      value={activeSceneId}
      onValueChange={(value) => onSelect(String(value))}
    >
      <TabsStrip>
        <Tabs.List
          className="flex items-start gap-1 min-w-0 overflow-x-auto [scrollbar-width:none]"
          aria-label="Cenas"
        >
          {groups.map((group) =>
            group.folder ? folderGroup(group.folder, group.scenes) : group.scenes.map(tab),
          )}
        </Tabs.List>
        <button
          type="button"
          className="flex-none inline-flex items-center gap-1.5 min-h-[46px] px-3 [font:600_var(--text-sm)/1.2_var(--font-sans)] text-muted border border-dashed border-line-strong rounded-md bg-bg/85 [transition:color_var(--duration-state)_var(--ease-out)] hover:text-text hover:bg-bg hover:border-muted [&_svg]:size-4"
          onClick={onAdd}
        >
          <IconPlus aria-hidden="true" stroke={1.8} />
          Nova cena
        </button>
      </TabsStrip>
      <Tabs.Panel value={activeSceneId} className="absolute inset-0 outline-none">
        {children}
      </Tabs.Panel>
      {folderDialog}
    </Tabs.Root>
  );
}

function TabsStrip({ children, ...props }: ComponentProps<"div">) {
  return (
    <div
      className="absolute z-2 top-[calc(var(--bar)+8px)] left-(--rail-space) right-(--tray-space) flex items-start gap-1.5 pointer-events-none *:pointer-events-auto data-narrow:items-center"
      {...props}
    >
      {children}
    </div>
  );
}
