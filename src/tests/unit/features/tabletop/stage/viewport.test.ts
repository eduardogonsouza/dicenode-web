import { describe, expect, it } from "vitest";
import { HOME_VIEWPORT, zoomAt } from "@/utils/tabletop/stage/viewport";

describe("viewport", () => {
  it("keeps the point under the cursor in place while zooming", () => {
    const focus = { x: 300, y: 200 };
    const zoomed = zoomAt(HOME_VIEWPORT, focus, 2);
    const offsetOnScreen = (HOME_VIEWPORT.x - focus.x) * HOME_VIEWPORT.zoom;
    expect((zoomed.x - focus.x) * zoomed.zoom).toBeCloseTo(offsetOnScreen);
    expect(zoomed.zoom).toBe(2);
  });
});
