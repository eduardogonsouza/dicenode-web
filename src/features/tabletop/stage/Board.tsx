import type { ReactNode } from "react";
import { Button } from "@/components/Button";
import type { ToolId } from "@/types/editor";
import type { TabletopScene } from "@/types/tabletop";
import { SceneCanvas } from "./SceneCanvas";
import styles from "./Stage.module.css";

interface BoardProps {
  scene: TabletopScene;
  live: boolean;
  tool: ToolId;
  plan?: ReactNode;
  selectedTokenId: string | null;
  onSelectToken: (tokenId: string | null) => void;
  onGoLive: () => void;
}

function isEmpty(scene: TabletopScene, plan: ReactNode) {
  return (
    !plan &&
    scene.background.imageDataUrl === null &&
    scene.tokens.length === 0 &&
    scene.objects.length === 0
  );
}

export function Board({
  scene,
  live,
  tool,
  plan,
  selectedTokenId,
  onSelectToken,
  onGoLive,
}: BoardProps) {
  return (
    <div className={styles.folder}>
      <div className={styles.board} data-tool={tool}>
        <SceneCanvas
          className={styles.canvas}
          scene={scene}
          audience="master"
          label={`Mapa da cena ${scene.name}`}
          plan={plan}
          rulers
          selectedTokenId={selectedTokenId}
          onSelectToken={onSelectToken}
        />
        {live && (
          <p key={scene.id} className={styles.onAir}>
            No ar<span className={styles.onAirDetail}> · os jogadores veem esta cena</span>
          </p>
        )}
        {isEmpty(scene, plan) && (
          <div className={styles.empty}>
            <h3>Cena em branco</h3>
            <p>Ainda sem mapa nem tokens.</p>
            {!live && (
              <Button tone="live" onClick={onGoLive}>
                Pôr esta cena no ar
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
