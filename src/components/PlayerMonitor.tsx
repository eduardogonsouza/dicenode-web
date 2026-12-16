import type { TokenImage } from "@/hooks/tabletop/useTokenVariants";
import type { ReactNode } from "react";
import { IconCopy, IconDeviceTv, IconEye, IconEyeOff } from "@tabler/icons-react";
import { toast } from "sonner";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { SceneCanvas } from "@/components/SceneCanvas";
import type { TabletopScene, TokenDisplay } from "@/types/tabletop";

const MONITOR_STATE = [
  "inline-flex items-center gap-[5px] px-[7px] py-0.5 [font:600_var(--text-xs)/1.2_var(--font-sans)]",
  "text-muted border border-line rounded-(--radius-pill)",
  "data-live:text-(--on-live) data-live:bg-live data-live:border-transparent",
  "data-live:before:content-[''] data-live:before:size-1.5 data-live:before:rounded-full data-live:before:bg-current",
].join(" ");

const SCREEN =
  "relative overflow-hidden mt-1.5 border border-line rounded-sm bg-bg animate-screen-in";

const SCREEN_CANVAS = "block w-full h-auto aspect-[1600/1000]";

const SCREEN_OVERLAY = [
  "absolute inset-0 grid place-content-center gap-1 p-3 text-center",
  "bg-[color-mix(in_srgb,var(--bg)_88%,transparent)]",
  "[&>strong]:[font:700_var(--text-sm)/1.2_var(--font-sans)] [&>strong]:text-text",
  "[&>span]:max-w-[24ch] [&>span]:[font:400_var(--text-xs)/1.4_var(--font-sans)] [&>span]:text-muted [&>span]:text-pretty",
].join(" ");

const CAPTION = "mt-1.5 mx-0 mb-0 [font:600_12px/1.3_var(--font-sans)] text-muted";
const SCENE_NUMBER =
  "mx-[7px] whitespace-nowrap [overflow-wrap:normal] [font:400_var(--text-md)/1_var(--font-stencil)] tracking-normal";

interface PlayerMonitorProps {
  scene: TabletopScene;
  number: string;
  waiting?: boolean;
  pause?: string | null;
  plan?: ReactNode;
  objectImages?: ReadonlyMap<string, string | null>;
  tokenImages?: ReadonlyMap<string, TokenImage>;
  display?: TokenDisplay;
  overlay?: ReactNode;
  linkPath: string | null;
  playerView: boolean;
  onOpen: () => void;
  onTogglePlayerView: () => void;
  children: ReactNode;
}

function copyPlayersLink(path: string) {
  void navigator.clipboard
    .writeText(`${window.location.origin}${path}`)
    .then(() => toast("Link da tela dos jogadores copiado."))
    .catch(() => toast("Não deu para copiar o link. Tente de novo."));
}

export function PlayerMonitor({
  scene,
  number,
  waiting = false,
  pause = null,
  plan,
  objectImages,
  tokenImages,
  display,
  overlay,
  linkPath,
  playerView,
  onOpen,
  onTogglePlayerView,
  children,
}: PlayerMonitorProps) {
  const statusLabel = waiting ? "Preparando" : pause ? "Pausada" : "No ar";
  const isLive = !waiting && !pause;

  return (
    <Card
      ruled
      label="Jogadores veem"
      meta={
        <span className={MONITOR_STATE} data-live={isLive || undefined}>
          {statusLabel}
        </span>
      }
    >
      <div>
        <div key={scene.id} className={SCREEN}>
          <SceneCanvas
            className={SCREEN_CANVAS}
            scene={scene}
            audience="players"
            label={`O que os jogadores veem na cena ${scene.name}`}
            plan={plan}
            objectImages={objectImages}
            tokenImages={tokenImages}
            display={display}
            overlay={overlay}
          />
          {(waiting || pause) && (
            <div className={SCREEN_OVERLAY} role="status">
              <strong>{waiting ? "Você ainda não mostrou nada" : "Tela pausada"}</strong>
              <span>
                {waiting
                  ? "Os jogadores veem o aviso “O mestre está preparando a mesa” até você clicar em Mostrar aos jogadores."
                  : pause}
              </span>
            </div>
          )}
        </div>
        <p className={CAPTION}>
          Cena que os jogadores veem:
          <span className={SCENE_NUMBER}>{number}</span>
          {scene.name}
        </p>
        <div className="mt-2 flex flex-wrap gap-2 *:grow">
          <Button onClick={onOpen}>
            <IconDeviceTv aria-hidden="true" />
            Abrir a tela dos jogadores
          </Button>
          {linkPath && (
            <Button onClick={() => copyPlayersLink(linkPath)}>
              <IconCopy aria-hidden="true" />
              Copiar o link para quem joga online
            </Button>
          )}
          <Button aria-keyshortcuts="G" onClick={onTogglePlayerView}>
            {playerView ? <IconEyeOff aria-hidden="true" /> : <IconEye aria-hidden="true" />}
            {playerView ? "Ver o mapa sem a névoa" : "Ver o mapa com a névoa"}
          </Button>
        </div>
      </div>
      {children}
    </Card>
  );
}
