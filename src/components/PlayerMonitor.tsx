import type { TokenImage } from "@/hooks/tabletop/useTokenVariants";
import type { ReactNode } from "react";
import { IconCopy, IconDeviceTv, IconEye, IconEyeOff } from "@tabler/icons-react";
import { toast } from "sonner";
import { Button } from "@/components/Button";
import { SceneCanvas } from "@/components/SceneCanvas";
import type { TabletopScene, TokenDisplay } from "@/types/tabletop";
import styles from "@/styles/tabletop.module.scss";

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
}: PlayerMonitorProps) {
  const statusLabel = waiting ? "Em espera" : pause ? "Pausa" : "No ar";
  const isLive = !waiting && !pause;

  return (
    <section className={styles.sidePanelMonitor} aria-label="O que os jogadores veem">
      <header>
        <h2>Jogadores veem</h2>
        <span className={styles.sidePanelMonitorState} data-live={isLive || undefined}>
          {statusLabel}
        </span>
      </header>
      <div key={scene.id} className={styles.sidePanelScreen}>
        <SceneCanvas
          className={styles.sidePanelScreenCanvas}
          scene={scene}
          audience="players"
          label={`Visão dos jogadores da cena ${scene.name}`}
          plan={plan}
          objectImages={objectImages}
          tokenImages={tokenImages}
          display={display}
          overlay={overlay}
        />
        {(waiting || pause) && (
          <div className={styles.sidePanelScreenOverlay} role="status">
            <strong>{waiting ? "Em espera" : "Em pausa"}</strong>
            <span>
              {waiting ? "Os jogadores veem a tela de preparo até você pôr uma cena no ar." : pause}
            </span>
          </div>
        )}
      </div>
      <p className={styles.sidePanelCaption}>
        <span>{number}</span>
        {scene.name}
      </p>
      <div className="mt-2 flex flex-wrap gap-2 *:grow">
        <Button onClick={onOpen}>
          <IconDeviceTv aria-hidden="true" />
          Abrir em outra janela
        </Button>
        {linkPath && (
          <Button onClick={() => copyPlayersLink(linkPath)}>
            <IconCopy aria-hidden="true" />
            Copiar link
          </Button>
        )}
        <Button aria-keyshortcuts="G" onClick={onTogglePlayerView}>
          {playerView ? <IconEyeOff aria-hidden="true" /> : <IconEye aria-hidden="true" />}
          {playerView ? "Voltar à vista do mestre" : "Ver no mapa"}
        </Button>
      </div>
    </section>
  );
}
