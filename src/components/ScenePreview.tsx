import { memo, useMemo } from "react";
import { SceneCanvas } from "@/components/SceneCanvas";
import { useTokenImages } from "@/hooks/tabletop/useTokenVariants";
import type { Audience } from "@/types/editor";
import type { TabletopDocument, TabletopScene } from "@/types/tabletop";

export type SceneLibrary = Pick<TabletopDocument, "tokenLibrary" | "objectLibrary" | "images">;

interface ScenePreviewProps {
  scene: TabletopScene;
  library: SceneLibrary;
  audience?: Audience;
  className?: string;
}

function sameScene(before: ScenePreviewProps, after: ScenePreviewProps) {
  return (
    before.scene === after.scene &&
    before.audience === after.audience &&
    before.className === after.className &&
    before.library.tokenLibrary === after.library.tokenLibrary &&
    before.library.objectLibrary === after.library.objectLibrary &&
    before.library.images === after.library.images
  );
}

export const ScenePreview = memo(function ScenePreview({
  scene,
  library,
  audience = "master",
  className,
}: ScenePreviewProps) {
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
        audience={audience}
        label={scene.name}
        tokenImages={tokenImages}
        objectImages={objectImages}
        cover
      />
    </span>
  );
}, sameScene);
