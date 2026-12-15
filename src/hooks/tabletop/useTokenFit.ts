import { useEffect, useMemo, useState } from "react";

type Silhouette = {
  aspect: number;
  left: number;
  right: number;
  top: number;
  bottom: number;
  edges: [number, number][];
};

export function measureSilhouette(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  aspect: number,
): Silhouette {
  const edges: [number, number][] = [];
  let left = 1,
    right = 0,
    top = 1,
    bottom = 0;
  for (let y = 0; y < height; y++) {
    let start = width,
      end = -1;
    for (let x = 0; x < width; x++) {
      if ((data[(y * width + x) * 4 + 3] ?? 0) < 12) continue;
      start = Math.min(start, x);
      end = x;
    }
    if (end < 0) continue;
    const a = start / width,
      b = (end + 1) / width;
    left = Math.min(left, a);
    right = Math.max(right, b);
    top = Math.min(top, y / height);
    bottom = (y + 1) / height;
    edges.push([a, y / height], [b, y / height], [a, bottom], [b, bottom]);
  }
  return { aspect, left, right, top, bottom, edges };
}

export function fitSilhouette(shape: Silhouette | null, circle: boolean, aspect: number) {
  if (!shape?.edges.length) return { zoom: 1, x: 0, y: 0 };
  const { left, right, top, bottom, edges } = shape;
  const cx = (left + right) / 2,
    cy = (top + bottom) / 2;
  const w = Math.min(1, shape.aspect / aspect),
    h = Math.min(1, aspect / shape.aspect);
  let diameter = Math.max((right - left) * w, (bottom - top) * h);
  if (circle) {
    for (const [x, y] of edges) {
      diameter = Math.max(diameter, 2 * Math.hypot((x - cx) * w, (y - cy) * h));
    }
  }
  const zoom = (circle ? 0.94 : 1) / diameter;
  return { zoom, x: (0.5 - cx) * w * zoom, y: (0.5 - cy) * h * zoom };
}

const cache = new Map<string, Promise<Silhouette | null>>();

function readShape(src: string) {
  const cached = cache.get(src);
  if (cached) return cached;
  const image = new Image();
  image.crossOrigin = "anonymous";
  image.src = src;
  const result = image
    .decode()
    .then(() => {
      const canvas = document.createElement("canvas");
      const scale = Math.min(1, 256 / Math.max(image.naturalWidth, image.naturalHeight));
      const width = (canvas.width = Math.max(1, Math.round(image.naturalWidth * scale)));
      const height = (canvas.height = Math.max(1, Math.round(image.naturalHeight * scale)));
      const context = canvas.getContext("2d");
      if (!context) return null;
      context.drawImage(image, 0, 0, width, height);
      return measureSilhouette(
        context.getImageData(0, 0, width, height).data,
        width,
        height,
        image.naturalWidth / image.naturalHeight,
      );
    })
    .catch(() => null);
  if (cache.size >= 64) cache.delete(cache.keys().next().value!);
  cache.set(src, result);
  return result;
}

export function useTokenFit(src: string | null, circle: boolean, aspect = 1) {
  const [loaded, setLoaded] = useState<{ src: string; shape: Silhouette | null }>();
  useEffect(() => {
    if (!src || typeof Image === "undefined" || !Image.prototype.decode) return;
    let current = true;
    void readShape(src).then((shape) => {
      if (current) setLoaded({ src, shape });
    });
    return () => {
      current = false;
    };
  }, [src]);
  return useMemo(
    () => fitSilhouette(loaded?.src === src ? loaded.shape : null, circle, aspect),
    [loaded, src, circle, aspect],
  );
}
