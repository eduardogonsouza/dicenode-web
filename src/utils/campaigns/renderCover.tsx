import courierBold from "@fontsource/courier-prime/files/courier-prime-latin-700-normal.woff2?inline";
import { renderToStaticMarkup } from "react-dom/server";
import { SceneCanvas } from "@/components/SceneCanvas";
import { liveTokenImages } from "@/utils/live/projection";
import { COVER_HEIGHT, COVER_WIDTH } from "@/utils/campaigns/cover";
import { encodeCanvas } from "@/utils/tabletop/editor/imageFiles";
import { loadIconSets } from "@/utils/tabletop/stamps/iconSet";
import { canvasTheme } from "@/utils/tabletop/stage/canvasTheme";
import type { TabletopScene } from "@/types/tabletop";
import stage from "@/styles/tabletop.module.scss";

const SVG_NAMESPACE = "http://www.w3.org/2000/svg";

const COVER_STYLE = `<style>
@font-face { font-family: "Courier Prime"; font-weight: 700; src: url("${courierBold}") format("woff2"); }
.${stage.stageStampOutline} { color: ${canvasTheme.outline}; }
.${stage.stageStampOutline} * { stroke: currentColor; stroke-width: calc(5px * var(--icon-scale, 1)); stroke-linejoin: round; }
</style>`;

function sceneMarkup(scene: TabletopScene, objectImages: ReadonlyMap<string, string | null>) {
  const markup = renderToStaticMarkup(
    <SceneCanvas
      scene={scene}
      audience="players"
      label={scene.name}
      objectImages={objectImages}
      tokenImages={liveTokenImages(scene)}
      cover
    />,
  );
  return markup.replace(
    /^<svg([^>]*)>/,
    `<svg xmlns="${SVG_NAMESPACE}" width="${COVER_WIDTH}" height="${COVER_HEIGHT}"$1>${COVER_STYLE}`,
  );
}

export async function coverMarkup(
  scene: TabletopScene,
  objectImages: ReadonlyMap<string, string | null>,
) {
  await loadIconSets(scene.objects.flatMap((object) => (object.icon ? [object.icon] : [])));
  return sceneMarkup(scene, objectImages);
}

async function loadImage(url: string) {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
}

export async function renderCover(
  scene: TabletopScene,
  objectImages: ReadonlyMap<string, string | null>,
): Promise<Blob> {
  const url = URL.createObjectURL(
    new Blob([await coverMarkup(scene, objectImages)], { type: "image/svg+xml" }),
  );
  try {
    const image = await loadImage(url);
    const canvas = new OffscreenCanvas(COVER_WIDTH, COVER_HEIGHT);
    canvas.getContext("2d")?.drawImage(image, 0, 0, COVER_WIDTH, COVER_HEIGHT);
    return await encodeCanvas(canvas, "image/jpeg");
  } finally {
    URL.revokeObjectURL(url);
  }
}
