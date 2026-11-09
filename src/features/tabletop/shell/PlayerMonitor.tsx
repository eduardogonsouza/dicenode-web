import type { ReactNode } from "react";
import { SceneCanvas } from "@/features/tabletop/stage/SceneCanvas";
import type { TabletopScene } from "@/types/tabletop";
import styles from "./SidePanel.module.css";

interface PlayerMonitorProps {
  scene: TabletopScene;
  number: string;
  plan?: ReactNode;
  objectImages?: ReadonlyMap<string, string | null>;
  overlay?: ReactNode;
}

export function PlayerMonitor({ scene, number, plan, objectImages, overlay }: PlayerMonitorProps) {
  return (
    <section className={styles.monitor} aria-label="O que os jogadores veem">
      <header>
        <h2>Jogadores veem</h2>
      </header>
      <div key={scene.id} className={styles.screen}>
        <SceneCanvas
          className={styles.screenCanvas}
          scene={scene}
          audience="players"
          label={`Visão dos jogadores da cena ${scene.name}`}
          plan={plan}
          objectImages={objectImages}
          overlay={overlay}
        />
      </div>
      <p className={styles.caption}>
        <span>{number}</span>
        {scene.name}
      </p>
    </section>
  );
}
