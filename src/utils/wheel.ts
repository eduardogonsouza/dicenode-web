const LINE_HEIGHT = 40;
const FALLBACK_PAGE_HEIGHT = 800;

export function wheelPixels(
  event: Pick<WheelEvent, "deltaX" | "deltaY" | "deltaMode">,
  pageHeight = typeof window === "undefined" ? FALLBACK_PAGE_HEIGHT : window.innerHeight,
) {
  const scale = event.deltaMode === 1 ? LINE_HEIGHT : event.deltaMode === 2 ? pageHeight : 1;
  return { x: event.deltaX * scale, y: event.deltaY * scale };
}

export function wheelZoomFactor(event: WheelEvent): number {
  const speed = event.ctrlKey && event.deltaMode === 0 ? 0.01 : 0.0015;
  return Math.exp(-wheelPixels(event).y * speed);
}
