import { filters } from "fabric";
import type { FabricImage } from "fabric";
import type { ImageAdjust } from "@/types/forge";

export const ADJ_DEFAULT: Readonly<ImageAdjust> = {
  brightness: 0,
  contrast: 0,
  saturation: 0,
  hue: 0,
  blur: 0,
  noise: 0,
  pixelate: 1,
  sepia: false,
  gray: false,
  invert: false,
  vintage: false,
};

export function adjustOf(image: FabricImage): ImageAdjust {
  return { ...ADJ_DEFAULT, ...(image.adj ?? {}) };
}

export function applyAdjust(image: FabricImage): void {
  const a = adjustOf(image);
  const list: InstanceType<(typeof filters)["BaseFilter"]>[] = [];
  if (a.brightness) list.push(new filters.Brightness({ brightness: a.brightness / 100 }));
  if (a.contrast) list.push(new filters.Contrast({ contrast: a.contrast / 100 }));
  if (a.saturation) list.push(new filters.Saturation({ saturation: a.saturation / 100 }));
  if (a.hue) list.push(new filters.HueRotation({ rotation: a.hue / 180 }));
  if (a.gray) list.push(new filters.Grayscale());
  if (a.sepia) list.push(new filters.Sepia());
  if (a.vintage) list.push(new filters.Vintage());
  if (a.invert) list.push(new filters.Invert());
  if (a.blur) list.push(new filters.Blur({ blur: a.blur / 100 }));
  if (a.noise) list.push(new filters.Noise({ noise: a.noise }));
  if (a.pixelate > 1) list.push(new filters.Pixelate({ blocksize: a.pixelate }));
  image.filters = list;
  image.applyFilters();
}
