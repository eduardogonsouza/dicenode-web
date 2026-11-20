import { useQuery } from "@tanstack/react-query";
import { getSnapshot } from "@/api/cloud";
import { resolveSnapshot } from "@/utils/cloud/assets";
import { playerScene } from "@/utils/tabletop/model/document";
import { SceneCanvas } from "@/components/tabletop/stage/SceneCanvas";
import { previewSnapshot } from "@/utils/campaigns/previewSnapshot";
import styles from "@/styles/pages.module.scss";

async function loadPreview(tabletopId: string) {
  const { snapshot } = await getSnapshot(tabletopId);
  if (!snapshot) return null;
  const document = await resolveSnapshot(previewSnapshot(snapshot), tabletopId);
  return {
    scene: playerScene(document),
    objectImages: new Map(document.objectLibrary.map((item) => [item.id, item.imageDataUrl])),
  };
}

function MasterPreview({ tabletopId }: { tabletopId: string }) {
  const preview = useQuery({
    queryKey: ["tabletop-preview", tabletopId],
    queryFn: () => loadPreview(tabletopId),
    retry: false,
  });
  if (!preview.data) return null;
  return (
    <SceneCanvas
      className={styles.campaignsPreviewCanvas}
      scene={preview.data.scene}
      audience="players"
      label={`Prévia de ${preview.data.scene.name}`}
      objectImages={preview.data.objectImages}
      cover
    />
  );
}

export function TablePreview({ tabletopId, empty }: { tabletopId: string; empty: boolean }) {
  return (
    <div className={styles.campaignsPreview}>
      {empty ? (
        <p className={styles.campaignsPreviewEmpty}>
          <b>Mesa vazia</b>
          Abra a mesa para montar a primeira cena.
        </p>
      ) : (
        <MasterPreview tabletopId={tabletopId} />
      )}
    </div>
  );
}
