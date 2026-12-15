import type { ReactNode } from "react";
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
  display?: TokenDisplay;
  overlay?: ReactNode;
}

export function PlayerMonitor({
  scene,
  number,
  waiting = false,
  pause = null,
  plan,
  objectImages,
  display,
  overlay,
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
    </section>
  );
}
