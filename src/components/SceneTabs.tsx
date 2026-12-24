import { Tabs } from "@base-ui/react/tabs";
import { IconChevronDown, IconChevronRight, IconPlus } from "@tabler/icons-react";
import { Fragment, useState, type KeyboardEvent, type ReactNode } from "react";
import { z } from "zod";
import { Button } from "@/components/Button";
import { Cabinet, CabinetDrawer, CabinetTrigger } from "@/components/Cabinet";
import { OptionsMenu } from "@/components/OptionsMenu";
import { SceneFolderDialog } from "@/components/SceneFolderDialog";
import { useMediaQuery } from "@/hooks/browser";
import { isConfirmingEnter } from "@/utils/keys";
import { readStored, writeStored } from "@/utils/storage";
import { groupScenes } from "@/utils/tabletop/model/scenes";
import type { TabletopScene } from "@/types/tabletop";

const PICKER_ACTIONS = "col-span-full mt-2 grid gap-2";
const SCENE_TABS_ANCHOR =
  "supports-[anchor-name:--scene-tab]:absolute supports-[anchor-name:--scene-tab]:[position-anchor:--scene-tab] supports-[anchor-name:--scene-tab]:[position-visibility:anchors-visible] supports-[anchor-name:--scene-tab]:m-0 supports-[anchor-name:--scene-tab]:bottom-[calc(anchor(bottom)+5px)]";
const SCENE_TABS_RENAME =
  "flex-none min-w-0 mt-2 py-0.5 px-1 [font:600_var(--text-xs)/1.2_var(--font-sans)] text-text bg-bg border-x-0 border-t-0 rounded-sm [border-bottom:1px_solid_var(--line)] outline-offset-1 focus-visible:[outline:2px_solid_var(--brand)] supports-[anchor-name:--scene-tab]:left-[calc(anchor(left)+40px)] supports-[anchor-name:--scene-tab]:right-[calc(anchor(right)+8px)]";
const SCENE_TABS_LIVE_MARK =
  "inline-flex items-center gap-[5px] ml-1 py-0.5 px-[7px] [font:600_var(--text-xs)/1.2_var(--font-sans)] text-(--on-live) bg-live rounded-full before:size-[7px] before:rounded-full before:bg-current shrink-0 whitespace-nowrap";
const SCENE_PICKER =
  "min-w-0 flex-1 [&>[aria-haspopup=dialog]]:h-11 [&>[aria-haspopup=dialog]]:min-h-11 [&>[aria-haspopup=dialog]]:py-0 [&_[aria-haspopup=dialog]>span:first-child]:min-w-0 [&_[aria-haspopup=dialog]>span:first-child>span:first-child]:truncate";
const SCENE_TABS_DESK = "absolute inset-0";
const SCENE_TABS_STRIP =
  "absolute z-2 top-(--bar) left-(--rail-space) right-(--tray-space) flex items-start gap-1 pointer-events-none *:pointer-events-auto data-narrow:top-[calc(var(--bar)+8px)] data-narrow:items-center";
const SCENE_TABS_PANEL = "absolute inset-0 outline-none";
const SCENE_TABS_LIST = "flex items-start gap-1 min-w-0 overflow-x-auto [scrollbar-width:none]";
const SCENE_TABS_TAB =
  "relative flex-none flex items-baseline gap-[7px] overflow-hidden px-[15px] pt-[9px] pb-2 [font:600_var(--text-xs)/1.2_var(--font-sans)] whitespace-nowrap text-text bg-surface border border-line border-t-0 rounded-b-md shadow-md [transition:background-color_var(--duration-state)_var(--ease-out),color_var(--duration-state)_var(--ease-out),padding_var(--duration-state)_var(--ease-out)] not-data-active:hover:bg-hover not-data-active:hover:border-muted data-active:pt-[13px] data-active:not-hover:bg-brand-soft data-active:border-brand data-active:shadow-[inset_0_0_0_1px_var(--brand)] data-active:hover:bg-[#b026ff40] focus-visible:outline-offset-[-4px] data-active:focus-visible:[outline:2px_solid_var(--brand)] in-data-renaming:data-active:[&>:not(:first-child)]:invisible supports-[anchor-name:--scene-tab]:data-active:[anchor-name:--scene-tab] supports-[anchor-name:--scene-tab]:data-active:pr-[calc(var(--control-height,24px)+12px)] data-live:after:absolute data-live:after:-inset-x-px data-live:after:-bottom-px data-live:after:h-[3px] data-live:after:bg-live data-live:after:origin-left data-live:after:animate-scene-live";
const SCENE_TABS_NUMBER = "[font:400_var(--text-md)/1_var(--font-stencil)] tracking-normal";
const SCENE_TABS_NAME = "max-w-[22ch] truncate";
const SCENE_TABS_ACTIONS =
  "flex-none flex gap-0.5 mt-1 text-brand-ink supports-[anchor-name:--scene-tab]:right-[calc(anchor(right)+6px)] supports-[anchor-name:--scene-tab]:text-text";
const SCENE_TABS_ACTION =
  "grid place-items-center size-[var(--control-height,24px)] p-0 bg-transparent border-none [transition:background-color_var(--duration-state)_var(--ease-out)] hover:bg-current/16 focus-visible:outline-offset-[-2px] focus-visible:[outline:2px_solid_var(--brand)] [&_svg]:size-3.5";
const SCENE_TABS_ADD =
  "flex-none inline-flex items-center gap-1.5 py-2 px-3 [font:600_var(--text-xs)/1.2_var(--font-sans)] text-muted border border-dashed border-line-strong border-t-0 rounded-b-md bg-bg/85 [transition:color_var(--duration-state)_var(--ease-out)] hover:text-text hover:bg-bg hover:border-muted [&_svg]:size-3.5 max-md:px-2.5 max-md:gap-0 max-md:[&_svg]:size-4";

const SCENE_TABS_FOLDER_GROUP = "flex-none flex items-start gap-1 pr-2 border-r border-line-strong";
const SCENE_TABS_FOLDER =
  "flex-none inline-flex items-center gap-1.5 py-[9px] px-3 [font:600_var(--text-xs)/1.2_var(--font-sans)] whitespace-nowrap text-text bg-bg border border-line-strong border-t-0 rounded-b-md [transition:background-color_var(--duration-state)_var(--ease-out)] hover:bg-hover hover:border-muted focus-visible:outline-offset-[-4px] [&_svg]:size-3.5";
const SCENE_TABS_FOLDER_COUNT = "text-muted tabular-nums";
const PICKER_FOLDER =
  "col-span-full m-0 mt-2 [font:600_var(--text-sm)/1.2_var(--font-sans)] text-muted";
const COLLAPSED_KEY = "dicenode-scene-folders";
const collapsedSchema = z.array(z.string());

interface SceneTabsProps {
  scenes: TabletopScene[];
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
      className={`${SCENE_TABS_ANCHOR} ${SCENE_TABS_RENAME}`}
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
  return <span className={SCENE_TABS_LIVE_MARK}>no ar</span>;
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
      <div data-scene-picker="" className={SCENE_PICKER}>
        <CabinetTrigger label={active.name} hint="Cenas" onOpen={() => setOpen(true)} />
      </div>
      <Cabinet open={open} onOpenChange={setOpen} title="Cenas">
        {folders.map((group) => (
          <Fragment key={group.folder}>
            <h3 className={PICKER_FOLDER}>{group.folder}</h3>
            {group.scenes.map(drawer)}
          </Fragment>
        ))}
        {folders.length > 0 && loose.length > 0 && <h3 className={PICKER_FOLDER}>Sem pasta</h3>}
        {loose.map(drawer)}
        <div className={PICKER_ACTIONS}>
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
      <Tabs.Root className={SCENE_TABS_DESK} value={activeSceneId}>
        <div data-narrow className={SCENE_TABS_STRIP} data-renaming={renaming || undefined}>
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
        </div>
        {folderDialog}
        <Tabs.Panel value={activeSceneId} className={SCENE_TABS_PANEL}>
          {children}
        </Tabs.Panel>
      </Tabs.Root>
    );
  }

  const tab = (scene: TabletopScene) => {
    const live = scene.id === liveSceneId;
    return (
      <Tabs.Tab
        key={scene.id}
        value={scene.id}
        className={SCENE_TABS_TAB}
        data-live={live || undefined}
        onDoubleClick={() => startRenaming(scene.id)}
        onKeyDown={(event) => {
          if (event.key === "F2") {
            startRenaming(scene.id);
          }
        }}
      >
        <span className={SCENE_TABS_NUMBER}>{sceneNumber(scenes, scene.id)}</span>
        <span className={SCENE_TABS_NAME} title={scene.name}>
          {scene.name}
        </span>
        {live && <LiveMark />}
      </Tabs.Tab>
    );
  };

  const folderGroup = (folder: string, members: TabletopScene[]) => {
    const closed = collapsed.includes(folder);
    const Chevron = closed ? IconChevronRight : IconChevronDown;
    const hidesLive =
      closed && liveSceneId !== activeSceneId && members.some((scene) => scene.id === liveSceneId);
    return (
      <div key={folder} role="presentation" className={SCENE_TABS_FOLDER_GROUP}>
        <button
          type="button"
          className={SCENE_TABS_FOLDER}
          aria-expanded={!closed}
          onClick={() => toggleFolder(folder)}
        >
          <Chevron aria-hidden="true" />
          <span className={SCENE_TABS_NAME}>{folder}</span>
          <span className={SCENE_TABS_FOLDER_COUNT}>{members.length}</span>
          {hidesLive && <LiveMark />}
        </button>
        {members.filter((scene) => !closed || scene.id === activeSceneId).map(tab)}
      </div>
    );
  };

  return (
    <Tabs.Root
      className={SCENE_TABS_DESK}
      value={activeSceneId}
      onValueChange={(value) => onSelect(String(value))}
    >
      <div className={SCENE_TABS_STRIP} data-renaming={renaming || undefined}>
        <Tabs.List className={SCENE_TABS_LIST} aria-label="Cenas">
          {groups.map((group) =>
            group.folder ? folderGroup(group.folder, group.scenes) : group.scenes.map(tab),
          )}
        </Tabs.List>
        {active && renaming && (
          <SceneNameField
            name={active.name}
            onCommit={(name) => onRename(active.id, name)}
            onClose={() => setRenaming(false)}
          />
        )}
        {active && !renaming && (
          <span className={`${SCENE_TABS_ANCHOR} ${SCENE_TABS_ACTIONS}`}>
            <OptionsMenu
              label={`Opções de ${active.name}`}
              triggerClassName={SCENE_TABS_ACTION}
              options={[
                { label: "Renomear", onSelect: () => setRenaming(true) },
                { label: "Mover para pasta…", onSelect: () => setMoving(true) },
                ...(scenes.length > 1
                  ? [{ label: "Apagar cena", onSelect: () => onDelete(active.id), danger: true }]
                  : []),
              ]}
            />
          </span>
        )}
        <button type="button" className={SCENE_TABS_ADD} onClick={onAdd}>
          <IconPlus aria-hidden="true" stroke={1.8} />
          <span className="max-md:sr-only">Nova cena</span>
        </button>
      </div>
      <Tabs.Panel value={activeSceneId} className={SCENE_TABS_PANEL}>
        {children}
      </Tabs.Panel>
      {folderDialog}
    </Tabs.Root>
  );
}
