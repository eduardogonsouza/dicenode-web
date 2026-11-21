import { useEffect, useRef, useState } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import styles from "@/styles/forge.module.scss";

interface PdfPagesProps {
  url: string;
  title: string;
  /** How closely the reader is looking; pages are drawn sharper when zoomed in. */
  zoom?: number;
}

/** Widest canvas a page is drawn on, to keep memory in check on phones. */
const MAX_CANVAS_WIDTH = 4096;

type Loaded = { pdf: PDFDocumentProxy; ratio: number } | "failed" | null;

interface Opening {
  loaded: Promise<{ pdf: PDFDocumentProxy; ratio: number }>;
  close: () => void;
}

function openPdf(url: string): Opening {
  let close = () => {};
  const loaded = (async () => {
    const pdfjs = await import("pdfjs-dist");
    pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
    const task = pdfjs.getDocument({ url });
    close = () => void task.destroy();
    const pdf = await task.promise;
    const first = await pdf.getPage(1);
    const viewport = first.getViewport({ scale: 1 });
    return { pdf, ratio: viewport.height / viewport.width };
  })();
  return { loaded, close: () => close() };
}

function PdfPage({
  pdf,
  number,
  ratio,
  sharpness,
}: {
  pdf: PDFDocumentProxy;
  number: number;
  ratio: number;
  sharpness: number;
}) {
  const holder = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [near, setNear] = useState(false);
  const [aspect, setAspect] = useState(ratio);

  useEffect(() => {
    const node = holder.current;
    if (!node) {
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setNear(true);
          observer.disconnect();
        }
      },
      { rootMargin: "600px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const node = canvas.current;
    const box = holder.current;
    if (!near || !node || !box) {
      return;
    }
    let cancelled = false;
    let task: { cancel: () => void } | null = null;
    void (async () => {
      const page = await pdf.getPage(number);
      if (cancelled) {
        return;
      }
      const base = page.getViewport({ scale: 1 });
      setAspect(base.height / base.width);
      const width = box.clientWidth || base.width;
      const density = Math.min(window.devicePixelRatio || 1, 2);
      const pixels = Math.min(MAX_CANVAS_WIDTH, width * density);
      const viewport = page.getViewport({ scale: pixels / base.width });
      node.width = Math.floor(viewport.width);
      node.height = Math.floor(viewport.height);
      const render = page.render({ canvas: node, viewport });
      task = render;
      await render.promise.catch(() => undefined);
    })();
    return () => {
      cancelled = true;
      task?.cancel();
    };
  }, [near, pdf, number, sharpness]);

  return (
    <div
      ref={holder}
      className={styles.forgePdfPage}
      style={{ aspectRatio: `1 / ${aspect}` }}
      aria-label={`Página ${number}`}
      role="img"
    >
      <canvas ref={canvas} />
    </div>
  );
}

function usePdf(url: string) {
  const [loaded, setLoaded] = useState<Loaded>(null);

  useEffect(() => {
    let cancelled = false;
    const opening = openPdf(url);
    opening.loaded.then(
      (result) => !cancelled && setLoaded(result),
      () => !cancelled && setLoaded("failed"),
    );
    return () => {
      cancelled = true;
      opening.close();
    };
  }, [url]);

  return loaded;
}

export function PdfCover({ url }: { url: string }) {
  const loaded = usePdf(url);
  if (loaded === null || loaded === "failed") {
    return null;
  }
  return <PdfPage pdf={loaded.pdf} number={1} ratio={loaded.ratio} sharpness={1} />;
}

export default function PdfPages({ url, title, zoom = 1 }: PdfPagesProps) {
  // Redraw only when the zoom crosses a step, not on every frame of a pinch.
  const sharpness = Math.ceil(zoom * 2) / 2;
  const loaded = usePdf(url);

  if (loaded === null) {
    return <p className={styles.forgeStatus}>Abrindo o PDF…</p>;
  }
  if (loaded === "failed") {
    return (
      <p className={styles.forgeStatus} role="alert">
        Não deu para abrir este PDF aqui. Use “Abrir o arquivo”.
      </p>
    );
  }
  const pages = Array.from({ length: loaded.pdf.numPages }, (_, index) => index + 1);
  return (
    <div className={styles.forgePdf} aria-label={`${title}, ${pages.length} páginas`}>
      {pages.map((number) => (
        <PdfPage
          key={number}
          pdf={loaded.pdf}
          number={number}
          ratio={loaded.ratio}
          sharpness={sharpness}
        />
      ))}
    </div>
  );
}
