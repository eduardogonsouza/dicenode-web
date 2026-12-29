import { createFader, type DriverEvents, type SoundDriver } from "./driver";

const RESUME_CHECK_MS = 400;

let context: AudioContext | null = null;

export function resumeSoundOutput() {
  void context?.resume().catch(() => undefined);
}

function connectGain(element: HTMLAudioElement) {
  context ??= new AudioContext();
  const output = context;
  const input = output.createMediaElementSource(element);
  const node = output.createGain();
  node.gain.value = 0;
  input.connect(node).connect(output.destination);
  return {
    fade(level: number, fadeMs: number) {
      const now = output.currentTime;
      node.gain.cancelScheduledValues(now);
      node.gain.setValueAtTime(node.gain.value, now);
      node.gain.linearRampToValueAtTime(level, now + Math.max(fadeMs, 10) / 1_000);
    },
    stop() {
      input.disconnect();
      node.disconnect();
    },
  };
}

function elementVolume(element: HTMLAudioElement) {
  element.volume = 0;
  return createFader((level) => {
    element.volume = level;
    element.muted = level === 0;
  });
}

export function openMediaDriver(
  url: string,
  ownFile: boolean,
  { onStatus, onAnchor, onReady }: DriverEvents,
): SoundDriver {
  const element = new Audio(url);
  element.preload = "auto";
  const output = ownFile ? connectGain(element) : elementVolume(element);
  let closed = false;
  let checkTimer: ReturnType<typeof setTimeout> | undefined;

  const report = (status: Parameters<DriverEvents["onStatus"]>[0]) => {
    if (!closed) {
      onStatus(status);
    }
  };
  const anchor = () => {
    if (!closed) {
      onAnchor();
    }
  };
  element.onloadedmetadata = () => {
    if (!closed) {
      onReady();
    }
  };
  element.onplaying = () => {
    report("playing");
    anchor();
  };
  element.onseeked = anchor;
  element.onwaiting = () => report("loading");
  element.onended = () => report("ended");
  element.onerror = () => report("error");

  return {
    finelySynced: true,
    play() {
      resumeSoundOutput();
      element.play().catch((error: unknown) => {
        const reason = error instanceof DOMException ? error.name : "";
        if (reason === "NotAllowedError") {
          report("blocked");
        } else if (reason !== "AbortError") {
          report("error");
        }
      });
      clearTimeout(checkTimer);
      checkTimer = setTimeout(() => {
        if (ownFile && !element.paused && context?.state === "suspended") {
          report("blocked");
        }
      }, RESUME_CHECK_MS);
    },
    pause: () => element.pause(),
    seek(seconds) {
      element.currentTime = seconds;
    },
    time: () => element.currentTime,
    duration: () =>
      Number.isFinite(element.duration) && element.duration > 0 ? element.duration : null,
    setLevel: output.fade,
    setLoop(loop) {
      element.loop = loop;
    },
    setRate(rate) {
      if (element.playbackRate !== rate) {
        element.playbackRate = rate;
      }
    },
    close() {
      closed = true;
      clearTimeout(checkTimer);
      element.pause();
      output.stop();
      element.removeAttribute("src");
      element.load();
    },
  };
}
