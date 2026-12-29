import { useLayoutEffect, useRef, type ReactNode, type RefObject } from "react";
import { COMPACT_STAGE_TOP, STAGE_TOP, useCompactLayout } from "@/utils/tabletop/editor/layout";
import { cardPlace } from "@/utils/tabletop/stage/cardPlace";
import type { Box } from "@/utils/tabletop/stage/transform";

interface SelectionBarProps {
  canvas: RefObject<SVGSVGElement | null>;
  box: Box;
  lift: number;
  children: ReactNode;
}

const GAP = 10;
const MARGIN = 8;
const TOOL_RAIL_SPACE = 88;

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

function placeBar(canvas: SVGSVGElement, bar: HTMLElement, box: Box, lift: number, roof: number) {
  const matrix = canvas.getScreenCTM();
  const surface = bar.offsetParent;
  if (!matrix || !(surface instanceof HTMLElement)) {
    return;
  }
  const area = surface.getBoundingClientRect();
  const top = new DOMPoint(box.x, box.y - box.height / 2).matrixTransform(matrix);
  const bottom = new DOMPoint(box.x, box.y + box.height / 2).matrixTransform(matrix);
  const above = top.y - lift - GAP - bar.offsetHeight;
  const y = above > area.top + roof ? above : bottom.y + GAP;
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
  bar.toggleAttribute("data-visible", !hidden);
  bar.style.transform = `translate(${x - area.left}px, ${y - area.top}px)`;
}

function placeCard(canvas: SVGSVGElement, card: HTMLElement, box: Box) {
  const matrix = canvas.getScreenCTM();
  const surface = card.offsetParent;
  if (!matrix || !(surface instanceof HTMLElement)) {
    return;
  }
  const area = surface.getBoundingClientRect();
  const start = new DOMPoint(box.x - box.width / 2, box.y - box.height / 2).matrixTransform(matrix);
  const end = new DOMPoint(box.x + box.width / 2, box.y + box.height / 2).matrixTransform(matrix);
  const target = { x: start.x, y: start.y, width: end.x - start.x, height: end.y - start.y };
  const size = { width: card.offsetWidth, height: card.offsetHeight };
  const height = { top: area.top + STAGE_TOP, bottom: area.bottom - TOOL_RAIL_SPACE };
  const { top } = cardPlace(target, size, { left: area.left, right: area.right, ...height });
  const span = { ...freeSpan(area, top, size.height), ...height };
  const free = cardPlace(target, size, span);
  const hidesToken = free.left < end.x && free.left + size.width > start.x;
  const { left } = hidesToken
    ? cardPlace(target, size, { ...span, left: area.left + MARGIN })
    : free;
  card.style.transform = `translate(${left - area.left}px, ${top - area.top}px)`;
}

export function SelectionCard({ canvas, box, children }: Omit<SelectionBarProps, "lift">) {
  const cardRef = useRef<HTMLDivElement>(null);
  const compact = useCompactLayout();

  useLayoutEffect(() => {
    const card = cardRef.current;
    if (card && compact) {
      card.style.transform = "";
    } else if (card && canvas.current) {
      placeCard(canvas.current, card, box);
    }
  });

  return (
    <div
      ref={cardRef}
      className="absolute z-4 top-0 left-0 w-[330px] in-data-compact:top-auto in-data-compact:left-auto in-data-compact:right-2 in-data-compact:bottom-(--dock-space) max-md:w-auto max-md:in-data-compact:left-2 [transition:opacity_var(--duration-state)_var(--ease-out)] [[data-tool]:active>&:not(:active)]:opacity-0"
      data-board-chrome
    >
      {children}
    </div>
  );
}

export function SelectionBar({ canvas, box, lift, children }: SelectionBarProps) {
  const barRef = useRef<HTMLDivElement>(null);
  const roof = useCompactLayout() ? COMPACT_STAGE_TOP : MARGIN;

  useLayoutEffect(() => {
    if (canvas.current && barRef.current) {
      placeBar(canvas.current, barRef.current, box, lift, roof);
    }
  });

  return (
    <div
      ref={barRef}
      className="absolute z-2 top-0 left-0 flex items-center gap-1 py-1.5 px-2 max-xl:gap-0.5 max-xl:px-1 max-xl:[&>[data-text-button]]:gap-0.5 [&>[data-text-button]]:mx-0 [&>[data-text-button]]:px-1 max-xl:[&>[data-text-button]]:px-0.5 overflow-x-auto overscroll-x-contain [scrollbar-width:thin] border border-line rounded-md [&>[data-text-button]]:flex-none text-text bg-surface shadow-md whitespace-nowrap not-data-visible:invisible [transition:opacity_var(--duration-state)_var(--ease-out)] [[data-tool]:active>&:not(:active)]:opacity-0 [&_svg]:size-4"
      role="toolbar"
      aria-label="Ações da seleção"
      data-board-chrome
    >
      {children}
    </div>
  );
}
