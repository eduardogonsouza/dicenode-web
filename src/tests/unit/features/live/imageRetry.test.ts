import { describe, expect, it } from "vitest";
import {
  INITIAL_IMAGE_STATE,
  nextImageState,
  playerRetryDelay,
  type ImageState,
} from "@/utils/live/imageRetry";

describe("nextImageState", () => {
  it("becomes unavailable after three consecutive no-url outcomes", () => {
    let state: ImageState = INITIAL_IMAGE_STATE;
    state = nextImageState(state, "no-url");
    expect(state).toEqual({ status: "loading", attempt: 1, emptyAnswers: 1 });
    state = nextImageState(state, "no-url");
    expect(state).toEqual({ status: "loading", attempt: 2, emptyAnswers: 2 });
    state = nextImageState(state, "no-url");
    expect(state).toEqual({ status: "unavailable" });
  });

  it("requires no-url outcomes to be consecutive", () => {
    let state: ImageState = INITIAL_IMAGE_STATE;
    state = nextImageState(state, "no-url");
    state = nextImageState(state, "network-error");
    state = nextImageState(state, "no-url");
    expect(state).toEqual({ status: "loading", attempt: 3, emptyAnswers: 1 });
  });

  it("never gives up on network errors", () => {
    let state: ImageState = INITIAL_IMAGE_STATE;
    for (let i = 0; i < 10; i += 1) {
      state = nextImageState(state, "network-error");
    }
    expect(state).toEqual({ status: "loading", attempt: 10, emptyAnswers: 0 });
  });

  it("transitions to ready on success", () => {
    const failedOnce = nextImageState(INITIAL_IMAGE_STATE, "no-url");
    expect(nextImageState(failedOnce, "ready")).toEqual({ status: "ready" });
  });
});

describe("playerRetryDelay", () => {
  it("doubles from 1 s up to 30 s", () => {
    expect(playerRetryDelay(0)).toBe(1_000);
    expect(playerRetryDelay(1)).toBe(2_000);
    expect(playerRetryDelay(4)).toBe(16_000);
    expect(playerRetryDelay(5)).toBe(30_000);
    expect(playerRetryDelay(20)).toBe(30_000);
  });
});
