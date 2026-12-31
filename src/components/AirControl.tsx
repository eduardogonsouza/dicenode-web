import {
  IconBroadcast,
  IconChevronDown,
  IconDeviceTv,
  IconEyeOff,
  IconFileText,
  IconPlayerPause,
} from "@tabler/icons-react";
import { Menu } from "@base-ui/react/menu";
import { useMemo } from "react";
import { Button, buttonClass } from "@/components/Button";
import { MenuItem, MenuPopup, MenuSeparator } from "@/components/Menu";
import { ScenePreview, type SceneLibrary } from "@/components/ScenePreview";
import { Tooltip } from "@/components/Tooltip";
import type { TabletopScene } from "@/types/tabletop";
import { plural } from "@/utils/format";
import type { AirState } from "@/utils/live/airState";
import { playerView } from "@/utils/live/projection";

interface AirControlProps {
  activeName: string;
  liveScene: TabletopScene | null;
  library: SceneLibrary;
  activeIsLive: boolean;
  air: AirState;
  screens: number;
  onShow: () => void;
  onHide: () => void;
  onOpenPlayers: () => void;
  onOpenMonitor: () => void;
  onShowDocument?: () => void;
}

function SeenNow({
  scene,
  library,
  screens,
  onOpen,
}: {
  scene: TabletopScene;
  library: SceneLibrary;
  screens: number;
  onOpen: () => void;
}) {
  const projection = useMemo(() => playerView(scene), [scene]);
  return (
    <Tooltip label="Abrir o painel Jogadores veem">
      <button
        type="button"
        className="group/seen flex flex-none max-md:hidden items-center gap-2 min-h-10 p-0 text-left text-text bg-transparent border-0 rounded-sm cursor-pointer focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2 pointer-coarse:min-h-11"
        data-seen-now
        aria-label={`Jogadores veem ${scene.name}`}
        onClick={onOpen}
      >
        <ScenePreview
          scene={projection}
          library={library}
          audience="players"
          className="flex-none w-[60px] h-[38px] border border-line-strong rounded-sm group-hover/seen:border-muted"
        />
        <span className="grid min-w-0 max-w-[14ch] pr-1.5 leading-[1.25] max-xl:hidden">
          <span className="truncate text-[length:var(--text-xs)] text-muted">
            {screens > 0
              ? `Jogadores veem · ${plural(screens, "tela", "telas")}`
              : "Jogadores veem"}
          </span>
          <strong className="truncate text-[length:var(--text-md)] font-semibold">
            {scene.name}
          </strong>
        </span>
      </button>
    </Tooltip>
  );
}

export function AirControl({
  activeName,
  liveScene,
  library,
  activeIsLive,
  air,
  screens,
  onShow,
  onHide,
  onOpenPlayers,
  onOpenMonitor,
  onShowDocument,
}: AirControlProps) {
  return (
    <div
      className="flex flex-none items-center gap-2"
      role="group"
      aria-label="No ar"
      data-tour="air"
    >
      {liveScene ? (
        <SeenNow scene={liveScene} library={library} screens={screens} onOpen={onOpenMonitor} />
      ) : (
        <span className="flex items-center gap-[7px] whitespace-nowrap text-[length:var(--text-sm)] text-muted max-xl:sr-only [&_svg]:size-[18px]">
          <IconEyeOff aria-hidden="true" />
          Jogadores não veem nada
        </span>
      )}
      {activeIsLive ? (
        <Menu.Root>
          <Menu.Trigger
            className={
              air.paused
                ? buttonClass("secondary", "whitespace-nowrap max-md:px-3")
                : buttonClass(
                    "live",
                    "whitespace-nowrap max-md:px-3 text-(--on-live) bg-live border-transparent",
                  )
            }
            aria-label={`${air.label}${air.detail ? `, ${air.detail}` : ""}: ${activeName}`}
          >
            {air.paused ? (
              <IconPlayerPause aria-hidden="true" />
            ) : (
              <span className="size-2 rounded-full bg-current" aria-hidden="true" />
            )}
            <span className="grid justify-items-start gap-0.5 text-left">
              {air.label}
              {air.detail && (
                <small className="[font:600_var(--text-xs)/1.1_var(--font-sans)] max-md:hidden">
                  {air.detail}
                </small>
              )}
            </span>
            <IconChevronDown aria-hidden="true" />
          </Menu.Trigger>
          <MenuPopup>
            <MenuItem onClick={onOpenPlayers}>
              <IconDeviceTv aria-hidden="true" />
              Abrir a tela dos jogadores
            </MenuItem>
            {onShowDocument && (
              <MenuItem onClick={onShowDocument}>
                <IconFileText aria-hidden="true" />
                Mostrar um documento
              </MenuItem>
            )}
            <MenuSeparator />
            <MenuItem danger onClick={onHide}>
              <IconEyeOff aria-hidden="true" />
              Tirar do ar
            </MenuItem>
          </MenuPopup>
        </Menu.Root>
      ) : (
        <Button
          tone="live"
          className="max-w-[26ch] max-xl:max-w-[20ch] max-md:max-w-[44vw] max-md:px-3 whitespace-nowrap"
          title={`Mostrar ${activeName}`}
          onClick={onShow}
        >
          <IconBroadcast aria-hidden="true" />
          <span className="min-w-0 truncate">Mostrar {activeName}</span>
        </Button>
      )}
    </div>
  );
}
