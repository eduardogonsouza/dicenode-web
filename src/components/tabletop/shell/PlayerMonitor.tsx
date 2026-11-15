import type { ReactNode } from "react";
import { SceneCanvas } from "@/components/tabletop/stage/SceneCanvas";
import type { TabletopScene } from "@/types/tabletop";
import styles from "@/styles/tabletop.module.scss";

interface PlayerMonitorProps {
  scene: TabletopScene;
  number: string;
  plan?: ReactNode;
  objectImages?: ReadonlyMap<string, string | null>;
  overlay?: ReactNode;
}

export function PlayerMonitor({ scene, number, plan, objectImages, overlay }: PlayerMonitorProps) {
  return (
    <section className={styles.sidePanelMonitor} aria-label="O que os jogadores veem">
      <header>
        <h2>Jogadores veem</h2>
      </header>
      <div key={scene.id} className={styles.sidePanelScreen}>
        <SceneCanvas
          className={styles.sidePanelScreenCanvas}
          scene={scene}
          audience="players"
          label={`Visão dos jogadores da cena ${scene.name}`}
          plan={plan}
          objectImages={objectImages}
          overlay={overlay}
        />
      </div>
      <p className={styles.sidePanelCaption}>
        <span>{number}</span>
        {scene.name}
      </p>
    </section>
  );
}
