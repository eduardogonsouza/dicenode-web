import { Tabs } from "@base-ui/react/tabs";
import { IconPencil, IconPlus, IconTrash, type TablerIcon } from "@tabler/icons-react";
import { useState, type ComponentProps, type KeyboardEvent, type ReactNode } from "react";
import { ScenePreview, type SceneLibrary } from "@/components/ScenePreview";
import { Tooltip } from "@/components/Tooltip";
import { isConfirmingEnter } from "@/utils/keys";
import { sceneNumber } from "@/utils/tabletop/model/scenes";
import type { TabletopScene } from "@/types/tabletop";

export interface SceneHandlers {
  onSelect: (sceneId: string) => void;
  onAdd: () => void;
  onRename: (sceneId: string, name: string) => void;
  onDelete: (sceneId: string) => void;
}

interface SceneTabsProps extends SceneHandlers {
  scenes: TabletopScene[];
  library: SceneLibrary;
  activeSceneId: string;
  liveSceneId: string | null;
  children: ReactNode;
}

interface SceneNameFieldProps {
  label?: string;
  name: string;
  onCommit: (name: string) => void;
  onClose: () => void;
}

function selectText(field: HTMLInputElement | null) {
  field?.select();
}

export function SceneNameField({
  label = "Nome da cena",
  name,
  onCommit,
  onClose,
}: SceneNameFieldProps) {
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
      ref={selectText}
      className="w-full min-w-0 min-h-[max(32px,var(--control-height,0px))] py-1 px-1.5 [font:600_var(--text-sm)/1.2_var(--font-sans)] text-text bg-bg border border-line-strong rounded-sm outline-offset-1 focus-visible:[outline:2px_solid_var(--brand)]"
      aria-label={label}
      defaultValue={name}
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

export function LiveMark() {
  return (
    <span className="flex-none py-0.5 px-[9px] [font:600_var(--text-xs)/1.35_var(--font-sans)] whitespace-nowrap text-(--on-live) bg-live rounded-(--radius-pill)">
      no ar
    </span>
  );
}

function SceneAction({
  icon: ActionIcon,
  hint,
  ...props
}: ComponentProps<"button"> & { icon: TablerIcon; hint: string }) {
  return (
    <Tooltip label={hint}>
      <button
        type="button"
        className="relative grid place-items-center size-7 min-h-0 min-w-0 after:absolute after:-inset-y-2 after:-inset-x-1.5 after:content-[''] p-0 text-text bg-bg/80 border-0 rounded-sm cursor-pointer hover:bg-bg focus-visible:outline-offset-[-2px] focus-visible:[outline:2px_solid_var(--brand)] [&_svg]:size-4"
        {...props}
      >
        <ActionIcon aria-hidden="true" />
      </button>
    </Tooltip>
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
  onDelete,
  children,
}: SceneTabsProps) {
  const [renaming, setRenaming] = useState(false);

  const startRenaming = (sceneId: string) => {
    onSelect(sceneId);
    setRenaming(true);
  };

  const card = (scene: TabletopScene) => {
    const live = scene.id === liveSceneId;
    const current = scene.id === activeSceneId;
    return (
      <div
        key={scene.id}
        role="presentation"
        className="relative flex-none overflow-hidden bg-raised border border-line-strong rounded-md [transition:background-color_var(--duration-state)_var(--ease-out),border-color_var(--duration-state)_var(--ease-out)] not-data-current:hover:bg-hover-raised not-data-current:hover:border-muted data-current:bg-brand-soft data-current:shadow-[inset_0_0_0_1px_var(--brand)] data-current:border-brand"
        data-current={current || undefined}
      >
        <Tabs.Tab
          value={scene.id}
          className="grid grid-cols-[minmax(0,1fr)] w-full p-0 text-left text-text bg-transparent border-0 rounded-md cursor-pointer focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-[-2px]"
          onDoubleClick={() => startRenaming(scene.id)}
          onKeyDown={(event) => {
            if (event.key === "F2") {
              startRenaming(scene.id);
            }
          }}
        >
          <span className="relative grid grid-cols-[minmax(0,1fr)]">
            <ScenePreview
              scene={scene}
              library={library}
              className="w-full aspect-video border-b border-line-strong"
            />
            {live && (
              <span className="absolute bottom-1.5 left-1.5 flex">
                <LiveMark />
              </span>
            )}
          </span>
          {!(current && renaming) && (
            <span className="flex items-baseline gap-[7px] min-w-0 py-[7px] px-[9px] [font:600_var(--text-sm)/1.35_var(--font-sans)]">
              <span className="[font:400_var(--text-sm)/1_var(--font-stencil)]">
                {sceneNumber(scenes, scene.id)}
              </span>
              <span className="truncate" title={scene.name}>
                {scene.name}
              </span>
            </span>
          )}
        </Tabs.Tab>
        {current && renaming && (
          <div className="p-1">
            <SceneNameField
              name={scene.name}
              onCommit={(name) => onRename(scene.id, name)}
              onClose={() => setRenaming(false)}
            />
          </div>
        )}
        {current && !renaming && (
          <div className="absolute top-1 inset-x-1 flex justify-between pointer-events-none *:pointer-events-auto">
            <SceneAction
              icon={IconPencil}
              hint="Renomear"
              aria-label={`Renomear ${scene.name}`}
              onClick={() => setRenaming(true)}
            />
            <SceneAction
              icon={IconTrash}
              hint="Apagar cena"
              aria-label={`Apagar ${scene.name}`}
              onClick={() => onDelete(scene.id)}
            />
          </div>
        )}
      </div>
    );
  };

  return (
    <Tabs.Root
      className="absolute inset-0"
      orientation="vertical"
      value={activeSceneId}
      onValueChange={(value) => onSelect(String(value))}
    >
      <div
        className="absolute z-2 top-[calc(var(--bar)+var(--edge))] left-(--edge) flex flex-col gap-1.5 w-33 max-h-[calc(100%-var(--bar)-var(--edge)-72px)] max-xl:max-h-[calc(100%-var(--bar)-var(--edge)-146px)] p-1.5 overflow-y-auto overscroll-contain [scrollbar-width:none] bg-bg border border-line rounded-lg in-data-compact:hidden"
        data-stage-cover
        data-board-chrome
        data-tour="scenes"
      >
        <Tabs.List className="flex flex-col flex-none gap-1.5" aria-label="Cenas">
          {scenes.map(card)}
        </Tabs.List>
        <button
          type="button"
          className="flex flex-none items-center justify-center gap-[7px] min-h-[max(38px,var(--control-height,0px))] [font:600_var(--text-sm)/1.2_var(--font-sans)] text-text bg-transparent border border-dashed border-line-strong rounded-md cursor-pointer [transition:background-color_var(--duration-state)_var(--ease-out)] hover:bg-hover hover:border-muted focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-[-2px] [&_svg]:size-4.5"
          aria-label="Nova cena"
          onClick={onAdd}
        >
          <IconPlus aria-hidden="true" stroke={1.8} />
          Cena
        </button>
      </div>
      <Tabs.Panel value={activeSceneId} className="absolute inset-0 outline-none">
        {children}
      </Tabs.Panel>
    </Tabs.Root>
  );
}
