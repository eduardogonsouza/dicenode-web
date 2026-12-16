import type { ImageDraft } from "@/utils/tabletop/model/library";
import type { EncodedImage } from "@/types/editor";

export const MAP_SIZE = 4_096;
export const TOKEN_IMAGE_SIZE = 512;
export const OBJECT_IMAGE_SIZE = 1_024;

const MAX_FILE_BYTES = 40 * 1024 * 1024;
const MAX_ANIMATED_BYTES = 4 * 1024 * 1024;
const ANIMATION_SCAN_BYTES = 64 * 1024;
const ACCEPTED = /^image\/(png|jpe?g|webp|gif)$/;
const ANIMATION_MARKERS: Record<string, string> = {
  "image/gif": "NETSCAPE2.0",
  "image/webp": "ANIM",
  "image/png": "acTL",
};

export const IMAGE_ACCEPT = "image/png,image/jpeg,image/webp,image/gif";

type FallbackType = "image/png" | "image/jpeg";

export class ImageFileError extends Error {}

function nameOf(file: File) {
  return (
    file.name
      .replace(/\.[^.]+$/, "")
      .trim()
      .slice(0, 48) || "Imagem"
  );
}

async function naturalSize(url: string) {
  const image = new Image();
  image.src = url;
  await image.decode();
  return { width: image.naturalWidth, height: image.naturalHeight };
}

export function toDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

export function extensionOf(blob: Blob) {
  return blob.type.split("/")[1] ?? "png";
}

export function isImageFile(file: File) {
  return ACCEPTED.test(file.type);
}

async function keepsAnimation(file: File) {
  const marker = ANIMATION_MARKERS[file.type];
  if (!marker || file.size > MAX_ANIMATED_BYTES) {
    return false;
  }
  const head = new Uint8Array(await file.slice(0, ANIMATION_SCAN_BYTES).arrayBuffer());
  return new TextDecoder("latin1").decode(head).includes(marker);
}

export function hasTransparency(canvas: OffscreenCanvas | HTMLCanvasElement) {
  try {
    const context = canvas.getContext("2d");
    if (!context || !("getImageData" in context)) {
      return true;
    }
    const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
    for (let index = 3; index < data.length; index += 4) {
      if (data[index] !== 255) {
        return true;
      }
    }
    return false;
  } catch {
    return true;
  }
}

export async function encodeCanvas(canvas: OffscreenCanvas, fallbackType: FallbackType) {
  const webp = await canvas.convertToBlob({ type: "image/webp", quality: 0.86 });
  if (webp.type === "image/webp") {
    return webp;
  }
  if (fallbackType === "image/jpeg" || !hasTransparency(canvas)) {
    return canvas.convertToBlob({ type: "image/jpeg", quality: 0.86 });
  }
  return webp;
}

export async function encodeImageFile(
  file: File,
  maxSize: number,
  fallbackType: FallbackType = "image/png",
): Promise<EncodedImage> {
  if (!isImageFile(file)) {
    throw new ImageFileError(`${file.name} não é uma imagem PNG, JPEG, WebP ou GIF.`);
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new ImageFileError(`${file.name} passa de 40 MB.`);
  }
  const url = URL.createObjectURL(file);
  try {
    const natural = await naturalSize(url).catch(() => {
      throw new ImageFileError(`Não deu para abrir ${file.name}.`);
    });
    const scale = Math.min(1, maxSize / Math.max(natural.width, natural.height));
    const width = Math.max(1, Math.round(natural.width * scale));
    const height = Math.max(1, Math.round(natural.height * scale));
    if (await keepsAnimation(file)) {
      return { name: nameOf(file), blob: file, width, height };
    }
    const bitmap = await createImageBitmap(file, {
      resizeWidth: width,
      resizeHeight: height,
      resizeQuality: "high",
    });
    const canvas = new OffscreenCanvas(width, height);
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0);
    bitmap.close();
    const blob = await encodeCanvas(canvas, fallbackType);
    if (
      file.type === "image/webp" &&
      scale === 1 &&
      blob.type !== "image/webp" &&
      file.size < blob.size
    ) {
      return { name: nameOf(file), blob: file, width, height };
    }
    return { name: nameOf(file), blob, width, height };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function readImageFile(
  file: File,
  maxSize: number,
  fallbackType?: FallbackType,
): Promise<ImageDraft> {
  const { blob, ...image } = await encodeImageFile(file, maxSize, fallbackType);
  return { ...image, imageDataUrl: await toDataUrl(blob) };
}

export function readMapFile(file: File) {
  return readImageFile(file, MAP_SIZE, "image/jpeg");
}

export async function readImageFiles(files: Iterable<File>, maxSize: number) {
  const drafts: ImageDraft[] = [];
  const errors: string[] = [];
  for (const file of files) {
    try {
      drafts.push(await readImageFile(file, maxSize));
    } catch (error) {
      errors.push(error instanceof ImageFileError ? error.message : `Falhou: ${file.name}.`);
    }
  }
  return { drafts, errors };
}
