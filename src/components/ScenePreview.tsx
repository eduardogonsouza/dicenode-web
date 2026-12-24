import { useMemo } from "react";
import { SceneCanvas } from "@/components/SceneCanvas";
import { useTokenImages } from "@/hooks/tabletop/useTokenVariants";
import type { TabletopDocument, TabletopScene } from "@/types/tabletop";

interface ScenePreviewProps {
  scene: TabletopScene;
  library: Pick<TabletopDocument, "tokenLibrary" | "objectLibrary" | "images">;
  className?: string;
}

export function ScenePreview({ scene, library, className }: ScenePreviewProps) {
  const tokenImages = useTokenImages(scene.tokens, library.tokenLibrary, library.images);
  const objectImages = useMemo(
    () => new Map(library.objectLibrary.map((item) => [item.id, item.imageDataUrl])),
    [library.objectLibrary],
  );
  return (
    <span className={`block overflow-hidden bg-bg ${className ?? ""}`} aria-hidden="true">
      <SceneCanvas
        className="block size-full pointer-events-none"
        scene={scene}
        audience="master"
        label={scene.name}
        tokenImages={tokenImages}
        objectImages={objectImages}
        cover
      />
    </span>
  );
}
