import { describe, expect, it } from "vitest";
import {
  HOME_VIEWPORT,
  MAX_ZOOM,
  MIN_ZOOM,
  fitViewport,
  panBy,
  viewBoxOf,
  zoomAt,
} from "./viewport";

describe("viewport", () => {
  it("frames the whole world with its rulers at home", () => {
    expect(viewBoxOf(HOME_VIEWPORT)).toBe("-40 -40 1640 1040");
  });

  it("keeps the point under the cursor in place while zooming", () => {
    const focus = { x: 300, y: 200 };
    const zoomed = zoomAt(HOME_VIEWPORT, focus, 2);
    const offsetOnScreen = (HOME_VIEWPORT.x - focus.x) * HOME_VIEWPORT.zoom;
    expect((zoomed.x - focus.x) * zoomed.zoom).toBeCloseTo(offsetOnScreen);
    expect(zoomed.zoom).toBe(2);
  });

  it("stops zooming at the limits", () => {
    const center = { x: HOME_VIEWPORT.x, y: HOME_VIEWPORT.y };
    expect(zoomAt(HOME_VIEWPORT, center, 100).zoom).toBe(MAX_ZOOM);
    expect(zoomAt(HOME_VIEWPORT, center, 0.01).zoom).toBe(MIN_ZOOM);
  });

  it("never pans the view centre off the world", () => {
    expect(panBy(HOME_VIEWPORT, { x: 5_000, y: -5_000 })).toEqual({ x: 0, y: 1000, zoom: 1 });
  });

  it("fits the world into the screen area the panels leave free", () => {
    const none = { top: 0, right: 0, bottom: 0, left: 0 };
    expect(fitViewport(1640, 1040, none)).toEqual(HOME_VIEWPORT);

    const fitted = fitViewport(1640, 1040, { top: 0, right: 820, bottom: 0, left: 0 });
    expect(fitted.zoom).toBeCloseTo(0.5);
    expect(fitted.x).toBeCloseTo(HOME_VIEWPORT.x + 820);
  });
});
