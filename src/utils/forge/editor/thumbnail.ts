import { StaticCanvas } from "fabric";
import { buildTemplate } from "@/utils/forge/editor/layers";
import type { ForgeTemplate } from "@/types/forge";

const SIDE = 520;
const cache = new Map<string, Promise<string>>();
let queue: Promise<unknown> = Promise.resolve();

async function render(template: ForgeTemplate): Promise<string> {
  const { objects } = await buildTemplate(template);
  const scale = SIDE / Math.max(template.w, template.h);
  const canvas = new StaticCanvas(undefined, {
    width: Math.round(template.w * scale),
    height: Math.round(template.h * scale),
    enableRetinaScaling: false,
    backgroundColor: "#ffffff",
    renderOnAddRemove: false,
  });
  canvas.setZoom(scale);
  objects.forEach((object) => canvas.add(object));
  canvas.renderAll();
  const url = canvas.toDataURL({ format: "jpeg", quality: 0.86, multiplier: 1 });
  await canvas.dispose();
  return url;
}

export function renderTemplateThumbnail(template: ForgeTemplate): Promise<string> {
  let pending = cache.get(template.id);
  if (!pending) {
    pending = queue.then(() => render(template));
    queue = pending.catch(() => null);
    cache.set(template.id, pending);
    pending.catch(() => cache.delete(template.id));
  }
  return pending;
}
