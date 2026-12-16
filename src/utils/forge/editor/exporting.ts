import type { Canvas } from "fabric";
import { hasTransparency } from "@/utils/tabletop/editor/imageFiles";

type Size = { w: number; h: number };
type Format = "png" | "jpg" | "pdf";

const IDENTITY: [number, number, number, number, number, number] = [1, 0, 0, 1, 0, 0];

async function withIdentity<T>(
  canvas: Canvas,
  background: string | null,
  render: () => Promise<T> | T,
): Promise<T> {
  const viewport = [...canvas.viewportTransform] as typeof IDENTITY;
  const previousBackground = canvas.backgroundColor;
  if (background) {
    canvas.backgroundColor = background;
  }
  canvas.viewportTransform = [...IDENTITY];
  try {
    return await render();
  } finally {
    canvas.backgroundColor = previousBackground;
    canvas.setViewportTransform(viewport);
  }
}

function region(size: Size) {
  return { left: 0, top: 0, width: size.w, height: size.h, multiplier: 1 };
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality?: number) {
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
}

export async function renderDocumentImage(canvas: Canvas, size: Size): Promise<Blob> {
  return withIdentity(canvas, null, async () => {
    const rendered = canvas.toCanvasElement(1, { left: 0, top: 0, width: size.w, height: size.h });
    const webp = await canvasToBlob(rendered, "image/webp", 0.92);
    if (webp && webp.type === "image/webp") {
      return webp;
    }
    if (!hasTransparency(rendered)) {
      const jpeg = await canvasToBlob(rendered, "image/jpeg", 0.92);
      if (jpeg) {
        return jpeg;
      }
    }
    const png = webp?.type === "image/png" ? webp : await canvasToBlob(rendered, "image/png");
    if (!png) {
      throw new Error("forge-render");
    }
    return png;
  });
}

function download(url: string, name: string) {
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
}

export async function exportDocument(
  canvas: Canvas,
  size: Size,
  format: Format,
  name: string,
): Promise<string> {
  const url = await withIdentity(canvas, format === "png" ? null : "#ffffff", () =>
    canvas.toDataURL({
      ...region(size),
      format: format === "png" ? "png" : "jpeg",
      quality: 0.93,
    }),
  );
  if (format === "pdf") {
    const { jsPDF } = await import("jspdf");
    const pdf = new jsPDF({
      orientation: size.w > size.h ? "landscape" : "portrait",
      unit: "px",
      format: [size.w, size.h],
      hotfixes: ["px_scaling"],
    });
    pdf.addImage(url, "JPEG", 0, 0, size.w, size.h);
    pdf.save(`${name}.pdf`);
    return `${name}.pdf`;
  }
  const file = `${name}.${format}`;
  download(url, file);
  return file;
}
