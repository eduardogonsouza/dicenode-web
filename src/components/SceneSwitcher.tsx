import { IconChevronDown, IconPencil, IconPlus, IconTrash } from "@tabler/icons-react";
import { useState } from "react";
import { Button } from "@/components/Button";
import { Dialog } from "@/components/Dialog";
import { StepBody, StepFoot } from "@/components/DialogSteps";
import { ScenePreview, type SceneLibrary } from "@/components/ScenePreview";
import { LiveMark, SceneNameField, type SceneHandlers } from "@/components/SceneTabs";
import { sceneNumber } from "@/utils/tabletop/model/scenes";
import type { TabletopScene } from "@/types/tabletop";

interface SceneSwitcherProps extends SceneHandlers {
  scenes: TabletopScene[];
  library: SceneLibrary;
  active: TabletopScene;
  liveSceneId: string | null;
}

interface SceneSheetProps extends SceneSwitcherProps {
  onClose: () => void;
}

function SceneSheet({
  scenes,
  library,
  active,
  liveSceneId,
  onSelect,
  onAdd,
  onRename,
  onDelete,
  onClose,
}: SceneSheetProps) {
  const [renaming, setRenaming] = useState(false);
  const others = scenes.filter((scene) => scene.id !== active.id);

  const closeAnd = (action: () => void) => () => {
    onClose();
    action();
  };

  return (
    <>
      <StepBody>
        <section
          className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-3 p-2.5 bg-brand-soft border border-brand rounded-md sm:grid-cols-[112px_minmax(0,1fr)_auto]"
          aria-label="Cena aberta"
        >
          <ScenePreview
            scene={active}
            library={library}
            className="self-center w-full aspect-video border border-line-strong rounded-sm"
          />
          <div className="grid content-center gap-0.5 min-w-0">
            <span className="flex items-center gap-2 [font:500_var(--text-sm)/1.35_var(--font-sans)] text-muted">
              Cena aberta
              {active.id === liveSceneId && <LiveMark />}
            </span>
            {renaming ? (
              <SceneNameField
                name={active.name}
                onCommit={(name) => onRename(active.id, name)}
                onClose={() => setRenaming(false)}
              />
            ) : (
              <strong className="line-clamp-2 [font:600_var(--text-lg)/1.35_var(--font-sans)]">
                {active.name}
              </strong>
            )}
          </div>
          <div className="max-sm:col-span-full grid grid-cols-2 self-center gap-2 [&>button]:min-h-11 max-sm:[&>button]:px-2">
            <Button aria-label={`Renomear ${active.name}`} onClick={() => setRenaming(true)}>
              <IconPencil aria-hidden="true" />
              Renomear
            </Button>
            <Button
              tone="danger"
              aria-label={`Apagar ${active.name}`}
              onClick={closeAnd(() => onDelete(active.id))}
            >
              <IconTrash aria-hidden="true" />
              Apagar
            </Button>
          </div>
        </section>
        {others.length > 0 && (
          <section className="grid gap-2" aria-labelledby="scene-switch-title">
            <h3
              id="scene-switch-title"
              className="m-0 [font:600_var(--text-md)/1.35_var(--font-sans)]"
            >
              Trocar para
            </h3>
            <ul className="grid grid-cols-2 sm:grid-cols-4 gap-2 m-0 p-0 list-none">
              {others.map((scene) => (
                <li key={scene.id} className="grid grid-cols-[minmax(0,1fr)]">
                  <button
                    type="button"
                    className="grid grid-cols-[minmax(0,1fr)] content-start overflow-hidden p-0 text-left text-text bg-raised border border-line-strong rounded-md cursor-pointer [transition:background-color_var(--duration-state)_var(--ease-out),border-color_var(--duration-state)_var(--ease-out)] hover:bg-hover-raised hover:border-muted focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2"
                    onClick={closeAnd(() => onSelect(scene.id))}
                  >
                    <span className="relative grid grid-cols-[minmax(0,1fr)]">
                      <ScenePreview
                        scene={scene}
                        library={library}
                        className="w-full aspect-video border-b border-line-strong"
                      />
                      {scene.id === liveSceneId && (
                        <span className="absolute bottom-1.5 left-1.5 flex">
                          <LiveMark />
                        </span>
                      )}
                    </span>
                    <span className="flex items-baseline gap-2 min-w-0 py-2.5 px-3 [font:600_var(--text-md)/1.35_var(--font-sans)]">
                      <span className="flex-none [font:400_var(--text-md)/1_var(--font-stencil)]">
                        {sceneNumber(scenes, scene.id)}
                      </span>
                      <span className="line-clamp-2">{scene.name}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </StepBody>
      <StepFoot>
        <span />
        <Button tone="primary" className="min-h-11" onClick={closeAnd(onAdd)}>
          <IconPlus aria-hidden="true" />
          Nova cena
        </Button>
      </StepFoot>
    </>
  );
}

export function SceneSwitcher(props: SceneSwitcherProps) {
  const { scenes, library, active, liveSceneId } = props;
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        className="@container absolute z-2 top-[calc(var(--bar)+8px)] left-2 w-[calc(100%-16px)] landscape:w-[min(340px,calc(100%-16px))] landscape:in-data-dock-open:w-[min(340px,calc(100%-var(--dock-card-width)-24px))] h-13 p-0 text-left text-text bg-surface border border-line-strong rounded-md cursor-pointer [transition:background-color_var(--duration-state)_var(--ease-out),border-color_var(--duration-state)_var(--ease-out)] hover:bg-hover hover:border-muted focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2"
        aria-haspopup="dialog"
        data-board-chrome
        data-tour="scenes"
        onClick={() => setOpen(true)}
      >
        <span className="flex items-center gap-2.5 pl-1.5 pr-3">
          <ScenePreview
            scene={active}
            library={library}
            className="flex-none h-9.5 aspect-video border border-line-strong rounded-sm @max-[320px]:hidden"
          />
          <span className="grid flex-1 min-w-0">
            <strong className="truncate [font:600_var(--text-md)/1.35_var(--font-sans)]">
              {active.name}
            </strong>
            <span className="flex items-center gap-1.5 min-w-0 [font:500_var(--text-xs)/1.35_var(--font-sans)] text-muted">
              <span className="truncate">
                {scenes.indexOf(active) + 1} de {scenes.length}
                <span className="@max-[345px]:hidden">
                  {scenes.length > 1 ? " cenas" : " cena"}
                </span>
              </span>
              {active.id === liveSceneId && <LiveMark />}
            </span>
          </span>
          <span className="flex flex-none items-center gap-1 [font:600_var(--text-md)/1_var(--font-sans)] text-brand-ink [&_svg]:size-4.5">
            {scenes.length > 1 ? (
              <span>
                Trocar<span className="@max-[240px]:hidden"> cena</span>
              </span>
            ) : (
              "Cenas"
            )}
            <IconChevronDown aria-hidden="true" />
          </span>
        </span>
      </button>
      <Dialog open={open} onOpenChange={setOpen} title="Cenas" framedHead={null}>
        <SceneSheet {...props} onClose={() => setOpen(false)} />
      </Dialog>
    </>
  );
}
