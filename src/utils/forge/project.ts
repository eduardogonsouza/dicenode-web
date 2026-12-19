import type { ForgeDesign } from "@/types/forge";
import {
  assetIdOf,
  collectSources,
  parseDesign,
  MAX_DOCUMENT_BYTES,
  MAX_DOCUMENT_SIDE,
  resolveSources,
} from "./design";
import { uploadImage } from "@/hooks/archive/queries";
import { z } from "zod";

const projectSchema = z.object({
  format: z.literal("dicenode-forja-1"),
  design: z.unknown(),
  images: z.record(z.string(), z.string()),
});
function imageIds(design: ForgeDesign) {
  const ids = new Set<string>();
  for (const src of collectSources(design)) {
    const id = assetIdOf(src);
    if (id) ids.add(id);
    else if (!/^\/forge\/[\w./-]+$/.test(src) || src.includes(".."))
      throw new Error("Imagem externa");
  }
  return ids;
}
function dataUrl(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}
export async function packProject(design: ForgeDesign, registry: ReadonlyMap<string, string>) {
  const sources = new Map(Array.from(registry, ([url, id]) => [id.toLowerCase(), url]));
  const images: Record<string, string> = {};
  for (const id of imageIds(design)) {
    const url = sources.get(id);
    if (!url) throw new Error("Imagem indisponível");
    const blob = await (await fetch(url)).blob();
    images[id] = await dataUrl(blob);
  }
  const file = new Blob([JSON.stringify({ format: "dicenode-forja-1", design, images })], {
    type: "application/json",
  });
  if (file.size > MAX_DOCUMENT_BYTES) throw new Error("Projeto maior que 50 MB");
  return file;
}
export async function unpackProject(file: File) {
  if (file.size > MAX_DOCUMENT_BYTES) throw new Error("Projeto maior que 50 MB");
  const raw = JSON.parse(await file.text(), (key, value: unknown) => {
    if (["__proto__", "prototype", "constructor"].includes(key))
      throw new Error("Projeto inválido");
    return value;
  });
  const project = projectSchema.parse(raw);
  const design = parseDesign(project.design);
  if (!design) throw new Error("Projeto inválido");
  const ids = imageIds(design);
  const files = new Map<string, File>();
  for (const id of ids) {
    const src = project.images[id];
    if (!src || !/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+=*$/.test(src))
      throw new Error("Imagem inválida");
    const blob = await (await fetch(src)).blob();
    files.set(id, new File([blob], id + "." + blob.type.split("/")[1], { type: blob.type }));
  }
  const mapped = new Map<string, string>();
  for (const [id, image] of files) {
    const uploaded = await uploadImage(image, MAX_DOCUMENT_SIDE);
    mapped.set(id, "asset:" + uploaded.assetId);
  }
  return resolveSources(design, mapped).design;
}
