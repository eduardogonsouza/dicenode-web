import { useSyncExternalStore } from "react";
import { createId } from "@/utils/id";
import { createFader, type DriverEvents, type SoundDriver } from "./driver";

const API_URL = "https://www.youtube.com/iframe_api";
const PLAYER_HOST = "https://www.youtube-nocookie.com";
const STATE = { ended: 0, playing: 1, paused: 2, buffering: 3 } as const;

interface YoutubePlayer {
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  setVolume: (volume: number) => void;
  mute: () => void;
  unMute: () => void;
  destroy: () => void;
}

interface PlayerOptions {
  host: string;
  videoId: string;
  width: string;
  height: string;
  playerVars: Record<string, string | number>;
  events: {
    onReady: () => void;
    onStateChange: (event: { data: number }) => void;
    onError: () => void;
    onAutoplayBlocked: () => void;
  };
}

interface YoutubeApi {
  Player: new (element: HTMLElement, options: PlayerOptions) => YoutubePlayer;
}

declare global {
  interface Window {
    YT?: Partial<YoutubeApi>;
    onYouTubeIframeAPIReady?: () => void;
  }
}

export interface YoutubeScreen {
  id: string;
  mount: (element: HTMLElement) => void;
}

let api: Promise<YoutubeApi> | null = null;
let screens: readonly YoutubeScreen[] = [];
const listeners = new Set<() => void>();

function setScreens(next: readonly YoutubeScreen[]) {
  screens = next;
  listeners.forEach((listener) => listener());
}

export function useYoutubeScreens() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    () => screens,
  );
}

function loadApi() {
  api ??= new Promise<YoutubeApi>((resolve, reject) => {
    const script = document.createElement("script");
    window.onYouTubeIframeAPIReady = () => resolve(window.YT as YoutubeApi);
    script.src = API_URL;
    script.onerror = () => {
      api = null;
      script.remove();
      reject(new Error("youtube"));
    };
    document.head.append(script);
  });
  return api;
}

export function openYoutubeDriver(
  videoId: string,
  { onStatus, onAnchor, onReady }: DriverEvents,
): SoundDriver {
  const id = createId("youtube");
  let player: YoutubePlayer | null = null;
  let closed = false;
  let wanted = false;
  let loop = false;
  let startAt = 0;
  const fader = createFader((level) => {
    player?.setVolume(Math.round(level * 100));
    if (level === 0) {
      player?.mute();
    } else {
      player?.unMute();
    }
  });
  let level = 0;

  const stateChanged = (state: number) => {
    if (state === STATE.playing) {
      onStatus("playing");
      onAnchor();
    } else if (state === STATE.buffering) {
      onStatus("loading");
    } else if (state === STATE.ended) {
      if (loop) {
        player?.seekTo(0, true);
        player?.playVideo();
      } else {
        onStatus("ended");
      }
    }
  };

  const mount = (element: HTMLElement) => {
    loadApi()
      .then(({ Player }) => {
        if (closed) {
          return;
        }
        const created = new Player(element, {
          host: PLAYER_HOST,
          videoId,
          width: "100%",
          height: "100%",
          playerVars: { playsinline: 1, rel: 0, origin: window.location.origin },
          events: {
            onReady() {
              if (closed) {
                return;
              }
              player = created;
              fader.fade(level, 0);
              if (startAt > 0) {
                created.seekTo(startAt, true);
              }
              onReady();
              if (wanted) {
                created.playVideo();
              }
            },
            onStateChange: ({ data }) => stateChanged(data),
            onError: () => onStatus("error"),
            onAutoplayBlocked: () => onStatus("blocked"),
          },
        });
      })
      .catch(() => onStatus("error"));
  };
  setScreens([...screens, { id, mount }]);

  return {
    finelySynced: false,
    play() {
      wanted = true;
      player?.playVideo();
    },
    pause() {
      wanted = false;
      player?.pauseVideo();
    },
    seek(seconds) {
      startAt = seconds;
      player?.seekTo(seconds, true);
    },
    time: () => player?.getCurrentTime() ?? startAt,
    duration: () => player?.getDuration() || null,
    setLevel(next, fadeMs) {
      level = next;
      if (player) {
        fader.fade(next, fadeMs);
      }
    },
    setLoop(next) {
      loop = next;
    },
    setRate: () => undefined,
    close() {
      closed = true;
      fader.stop();
      player?.destroy();
      setScreens(screens.filter((screen) => screen.id !== id));
    },
  };
}
