export type ImageState =
  | { status: "loading"; attempt: number; emptyAnswers: number }
  | { status: "ready" }
  | { status: "unavailable" };

export type ImageOutcome = "ready" | "network-error" | "no-url";

export const INITIAL_IMAGE_STATE: ImageState = { status: "loading", attempt: 0, emptyAnswers: 0 };

const BASE_DELAY_MS = 1_000;
const MAX_DELAY_MS = 30_000;
const MAX_EMPTY_ANSWERS = 3;

export function nextImageState(state: ImageState, outcome: ImageOutcome): ImageState {
  if (outcome === "ready") {
    return { status: "ready" };
  }
  const attempt = (state.status === "loading" ? state.attempt : 0) + 1;
  if (outcome === "no-url") {
    const emptyAnswers = (state.status === "loading" ? state.emptyAnswers : 0) + 1;
    if (emptyAnswers >= MAX_EMPTY_ANSWERS) {
      return { status: "unavailable" };
    }
    return { status: "loading", attempt, emptyAnswers };
  }
  return { status: "loading", attempt, emptyAnswers: 0 };
}

export function playerRetryDelay(attempt: number): number {
  return Math.min(BASE_DELAY_MS * 2 ** Math.max(0, attempt), MAX_DELAY_MS);
}
