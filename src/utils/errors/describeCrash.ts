const MAX_MESSAGE = 300;
const MAX_STACK = 4_000;
const MAX_PATH = 200;

const FRAME = /:\d+:\d+\)?$/;
const PLAIN_SEGMENT = /^[a-z-]{1,20}$/;

export interface Crash {
  message: string;
  stack: string;
  path: string;
}

const withoutPersonalData = (text: string) =>
  text
    .replace(/"[^"]*"|“[^”]*”/g, "“…”")
    .replace(/[^\s@/]+@[^\s@/:]+\.[a-z]{2,}/gi, "(e-mail)")
    .replace(/[?#][^\s:)]*/g, "")
    .replace(/[0-9a-f]{8}-[0-9a-f-]{27}|[\w-]{32,}/gi, "(id)");

const withoutIds = (path: string) =>
  path
    .split("/")
    .map((segment) => (segment === "" || PLAIN_SEGMENT.test(segment) ? segment : ":id"))
    .join("/");

export function describeCrash(error: Error, path: string): Crash {
  const frames = (error.stack ?? "").split("\n").filter((line) => FRAME.test(line.trim()));
  return {
    message: withoutPersonalData(`${error.name}: ${error.message}`).slice(0, MAX_MESSAGE),
    stack: withoutPersonalData(frames.join("\n")).slice(0, MAX_STACK),
    path: withoutIds(path).slice(0, MAX_PATH),
  };
}
