import { useLayoutEffect, useRef, type ReactNode, type RefObject } from "react";
import type { Box } from "@/utils/tabletop/stage/transform";
import styles from "@/styles/tabletop.module.scss";

interface SelectionBarProps {
  canvas: RefObject<SVGSVGElement | null>;
  box: Box;
  lift: number;
  children: ReactNode;
}

const GAP = 10;
const MARGIN = 8;

function freeSpan(area: DOMRect, top: number, height: number) {
  let left = area.left + MARGIN;
  let right = area.right - MARGIN;
  for (const cover of document.querySelectorAll("[data-stage-cover]")) {
    const rect = cover.getBoundingClientRect();
    if (rect.bottom < top || rect.top > top + height) {
      continue;
    }
    if (rect.left + rect.width / 2 < area.left + area.width / 2) {
      left = Math.max(left, rect.right + MARGIN);
    } else {
      right = Math.min(right, rect.left - MARGIN);
    }
  }
  return { left, right };
}

function placeBar(canvas: SVGSVGElement, bar: HTMLElement, box: Box, lift: number) {
  const matrix = canvas.getScreenCTM();
  const surface = bar.offsetParent;
  if (!matrix || !(surface instanceof HTMLElement)) {
    return;
  }
  const area = surface.getBoundingClientRect();
  const top = new DOMPoint(box.x, box.y - box.height / 2).matrixTransform(matrix);
  const bottom = new DOMPoint(box.x, box.y + box.height / 2).matrixTransform(matrix);
  const above = top.y - lift - GAP - bar.offsetHeight;
  const y = above > area.top + MARGIN ? above : bottom.y + GAP;
  const span = freeSpan(area, y, bar.offsetHeight);
  const available = Math.max(0, span.right - span.left);
  bar.style.maxWidth = `${available}px`;
  const x = Math.min(
    Math.max(top.x - bar.offsetWidth / 2, span.left),
    span.right - bar.offsetWidth,
  );
  const hidden =
    top.x < span.left ||
    top.x > span.right ||
    bottom.y < area.top ||
    top.y > area.bottom ||
    y + bar.offsetHeight > area.bottom ||
    available < 140;
  bar.style.visibility = hidden ? "hidden" : "visible";
  bar.style.transform = `translate(${x - area.left}px, ${y - area.top}px)`;
}

export function SelectionBar({ canvas, box, lift, children }: SelectionBarProps) {
  const barRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (canvas.current && barRef.current) {
      placeBar(canvas.current, barRef.current, box, lift);
    }
  });

  return (
    <div
      ref={barRef}
      className={styles.selectionBar}
      role="toolbar"
      aria-label="Ações da seleção"
      data-board-chrome
    >
      {children}
    </div>
  );
}
