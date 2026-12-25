import { Menu } from "@base-ui/react/menu";
import { IconMap2, IconPlus } from "@tabler/icons-react";
import { useState } from "react";
import { MenuGroupLabel, MenuItem, MenuPopup, MenuSeparator } from "@/components/Menu";
import { SceneFolderDialog } from "@/components/SceneFolderDialog";
import { LiveMark, SceneNameField, sceneNumber, type SceneHandlers } from "@/components/SceneTabs";
import { TableMenuItems, type TableMenuActions } from "@/components/TableMenu";
import type { SaveState } from "@/hooks/tabletop/useSaveState";
import type { TabletopScene } from "@/types/tabletop";
import { foldersOf, groupScenes } from "@/utils/tabletop/model/scenes";

interface SceneMenuProps extends SceneHandlers {
  scenes: TabletopScene[];
  active: TabletopScene;
  liveSceneId: string | null;
  place: string;
  save: SaveState;
  compact: boolean;
  tableMenu: TableMenuActions;
}

export function SceneMenu({
  scenes,
  active,
  liveSceneId,
  place,
  save,
  compact,
  tableMenu,
  onSelect,
  onAdd,
  onRename,
  onMoveToFolder,
  onDelete,
}: SceneMenuProps) {
  const [renaming, setRenaming] = useState(false);
  const [moving, setMoving] = useState(false);
  const sceneItem = (scene: TabletopScene) => (
    <MenuItem
      key={scene.id}
      aria-current={scene.id === active.id || undefined}
      className="aria-[current]:bg-brand-soft"
      onClick={() => onSelect(scene.id)}
    >
      <IconMap2 aria-hidden="true" />
      <span className="flex-1 min-w-0 truncate">
        {sceneNumber(scenes, scene.id)} {scene.name}
      </span>
      {scene.id === liveSceneId && <LiveMark />}
    </MenuItem>
  );

  if (renaming) {
    return (
      <div className="w-[min(220px,100%)] min-w-0">
        <SceneNameField
          name={active.name}
          onCommit={(name) => onRename(active.id, name)}
          onClose={() => setRenaming(false)}
        />
      </div>
    );
  }

  return (
    <>
      <Menu.Root>
        <Menu.Trigger
          className="grid grid-cols-[minmax(0,auto)] content-center min-w-0 min-h-[max(40px,var(--control-height,0px))] py-0 px-2 max-md:px-1 text-left text-text bg-transparent border-0 rounded-sm cursor-pointer [transition:background-color_var(--duration-state)_var(--ease-out)] hover:bg-hover focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-[-2px]"
          aria-label={`Cenas: ${active.name}`}
        >
          <strong className="truncate [font:600_var(--text-lg)/1.35_var(--font-sans)]">
            {active.name}
          </strong>
          <span
            className="grid grid-cols-[minmax(0,auto)] min-w-0 [font:500_var(--text-xs)/1.35_var(--font-sans)] text-muted *:[grid-area:1/1] max-md:data-[tone=ok]:hidden"
            data-tone={save.tone}
          >
            <span className="truncate in-data-[tone=busy]:invisible in-data-[tone=error]:invisible max-md:hidden">
              {place}
            </span>
            {save.tone !== "ok" && (
              <span
                className="truncate md:not-data-error:w-0 md:min-w-full data-error:text-(--live-soft)"
                data-error={save.tone === "error" || undefined}
              >
                {save.short}
              </span>
            )}
          </span>
        </Menu.Trigger>
        <MenuPopup align="start" className="w-[min(320px,100vw_-_32px)]">
          <p className="m-0 py-2 px-3 [font:500_var(--text-sm)/1.35_var(--font-sans)] text-muted">
            {save.long}
          </p>
          {save.retry && <MenuItem onClick={save.retry.run}>{save.retry.label}</MenuItem>}
          <MenuSeparator />
          {groupScenes(scenes).map((group) =>
            group.folder ? (
              <Menu.Group key={group.folder}>
                <MenuGroupLabel>{group.folder}</MenuGroupLabel>
                {group.scenes.map(sceneItem)}
              </Menu.Group>
            ) : (
              group.scenes.map(sceneItem)
            ),
          )}
          <MenuItem onClick={onAdd}>
            <IconPlus aria-hidden="true" />
            Nova cena
          </MenuItem>
          {compact && (
            <>
              <MenuSeparator />
              <MenuItem onClick={() => setRenaming(true)}>Renomear {active.name}</MenuItem>
              <MenuItem onClick={() => setMoving(true)}>Mover para pasta…</MenuItem>
              {scenes.length > 1 && (
                <MenuItem danger onClick={() => onDelete(active.id)}>
                  Apagar {active.name}
                </MenuItem>
              )}
              <MenuSeparator />
              <TableMenuItems {...tableMenu} />
            </>
          )}
        </MenuPopup>
      </Menu.Root>
      <span className="sr-only" role="status">
        {save.long}
      </span>
      {moving && (
        <SceneFolderDialog
          scene={active}
          folders={foldersOf(scenes)}
          onMove={(folder) => onMoveToFolder(active.id, folder)}
          onClose={() => setMoving(false)}
        />
      )}
    </>
  );
}
