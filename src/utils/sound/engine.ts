import type { SoundSource, SoundVoice, VoiceStatus } from "@/types/sound";
import type { SoundDriver } from "./driver";
import { soundFileUrl, type FetchSoundFile } from "./files";
import { SOUND_KINDS, type SoundKind } from "./kinds";
import { openMediaDriver, resumeSoundOutput } from "./mediaDriver";
import { correctionFor, timelineTarget } from "./sync";
import { duckedKinds, duckedLevel } from "./voices";
import { openYoutubeDriver } from "./youtubeDriver";

const QUICK_FADE_MS = 400;
const PAUSE_FADE_MS = 150;
const LEVEL_FADE_MS = 120;
const DUCK_FADE_MS = 300;
const SYNC_MS = 1_000;
const SEEK_REST_MS = 3_000;
const COARSE_DRIFT = 1.5;
const START_GRACE = 1.5;
const LET_FINISH_SECONDS = 1;
const SAME_ANCHOR_MS = 60;
const UNLOCK_EVENTS = ["click", "keyup"] as const;

export interface SoundOutputLevels {
  volume: number;
  muted: boolean;
  kinds?: Partial<Record<SoundKind, number>>;
}

export interface SoundEngineState {
  statuses: ReadonlyMap<string, VoiceStatus>;
  anchors: ReadonlyMap<string, number>;
  blocked: boolean;
}

export interface SoundEvent {
  type: "ended" | "ending" | "failed";
  voice: SoundVoice;
}

interface ApplyOptions {
  fade: number;
  ducking: boolean;
}

interface Active {
  voice: SoundVoice;
  driver: SoundDriver | null;
  status: VoiceStatus;
  anchor: number | null;
  seekedAt: number;
  fadeInMs: number;
  warnedEnding: boolean;
  leaving: boolean;
  level: number;
  pauseTimer?: ReturnType<typeof setTimeout>;
}

const EMPTY_STATE: SoundEngineState = { statuses: new Map(), anchors: new Map(), blocked: false };

function sameSource(left: SoundSource, right: SoundSource) {
  if (left.type === "file") {
    return right.type === "file" && left.id === right.id;
  }
  return left.type === "url"
    ? right.type === "url" && left.url === right.url
    : right.type === "youtube" && left.videoId === right.videoId;
}

function isBackground(kind: SoundKind) {
  return kind === "music" || kind === "ambient";
}

export type SoundEngine = ReturnType<typeof createSoundEngine>;

export function createSoundEngine(fetchMissing?: FetchSoundFile) {
  const active = new Map<string, Active>();
  const listeners = new Set<() => void>();
  const eventListeners = new Set<(event: SoundEvent) => void>();
  let state = EMPTY_STATE;
  let output: SoundOutputLevels = { volume: 1, muted: false };
  let options: ApplyOptions = { fade: 0, ducking: true };
  let ducked: ReadonlySet<SoundKind> = new Set();
  let ticker: ReturnType<typeof setInterval> | undefined;

  const publish = () => {
    const entries = [...active.values()];
    state = {
      statuses: new Map(entries.map(({ voice, status }) => [voice.id, status])),
      anchors: new Map(
        entries.flatMap(({ voice, anchor }) => (anchor === null ? [] : [[voice.id, anchor]])),
      ),
      blocked: entries.some(({ status }) => status === "blocked"),
    };
    UNLOCK_EVENTS.forEach((event) =>
      state.blocked
        ? window.addEventListener(event, unlock, true)
        : window.removeEventListener(event, unlock, true),
    );
    listeners.forEach((listener) => listener());
  };

  const emit = (type: SoundEvent["type"], voice: SoundVoice) =>
    eventListeners.forEach((listener) => listener({ type, voice }));

  const levelOf = ({ voice }: Active) =>
    output.muted
      ? 0
      : voice.level *
        duckedLevel(voice.kind, ducked) *
        output.volume *
        (output.kinds?.[voice.kind] ?? 1);

  const moveLevel = (entry: Active, level: number, fadeMs: number) => {
    if (entry.driver && entry.level !== level) {
      entry.level = level;
      entry.driver.setLevel(level, fadeMs);
    }
  };

  const refreshLevels = (fadeMs: number) => {
    for (const entry of active.values()) {
      if (!entry.voice.paused) {
        moveLevel(entry, levelOf(entry), fadeMs);
      }
    }
  };

  const refreshDucking = () => {
    const speaking = [...active.values()].filter(
      ({ status }) => status === "playing" || status === "loading",
    );
    const next: ReadonlySet<SoundKind> = options.ducking
      ? duckedKinds(speaking.map(({ voice }) => voice))
      : new Set();
    if (SOUND_KINDS.some((kind) => next.has(kind) !== ducked.has(kind))) {
      ducked = next;
      refreshLevels(DUCK_FADE_MS);
    }
  };

  const align = (entry: Active) => {
    const { voice, driver, status } = entry;
    const duration = driver?.duration();
    if (!driver || !duration || voice.startedAt === undefined || voice.paused) {
      return;
    }
    const now = Date.now();
    const { position, over } = timelineTarget(voice.startedAt, now, duration, voice.loop);
    const current = driver.time();
    if (over) {
      if (status !== "ended" && duration - current > LET_FINISH_SECONDS) {
        driver.pause();
        changeStatus(entry, "ended");
      }
      return;
    }
    if (!isBackground(voice.kind) && position < START_GRACE && current === 0) {
      return;
    }
    const correction = correctionFor(current, position, duration, voice.loop);
    const tooSmall = !driver.finelySynced && Math.abs(position - current) < COARSE_DRIFT;
    if (correction.type === "none" || tooSmall) {
      driver.setRate(1);
    } else if (correction.type === "rate" && driver.finelySynced) {
      driver.setRate(correction.rate);
    } else if (now - entry.seekedAt > SEEK_REST_MS) {
      entry.seekedAt = now;
      driver.setRate(1);
      driver.seek(position);
    }
  };

  const warnEnding = (entry: Active) => {
    const { voice, driver, warnedEnding, status } = entry;
    const duration = driver?.duration();
    if (warnedEnding || voice.loop || status !== "playing" || !driver || !duration) {
      return;
    }
    const left = duration - driver.time();
    if (left > 0 && left <= options.fade && duration > options.fade * 3) {
      entry.warnedEnding = true;
      emit("ending", voice);
    }
  };

  const tick = () => {
    for (const entry of active.values()) {
      if (entry.voice.startedAt === undefined) {
        warnEnding(entry);
      } else {
        align(entry);
      }
    }
  };

  const keepTicking = () => {
    if (active.size === 0) {
      clearInterval(ticker);
      ticker = undefined;
    } else {
      ticker ??= setInterval(tick, SYNC_MS);
    }
  };

  function changeStatus(entry: Active, status: VoiceStatus) {
    if (active.get(entry.voice.id) !== entry || entry.status === status) {
      return;
    }
    entry.status = status;
    if (entry.leaving && status === "ended") {
      remove(entry, 0);
    }
    refreshDucking();
    publish();
    if (status === "ended") {
      emit("ended", entry.voice);
    } else if (status === "error") {
      emit("failed", entry.voice);
    }
  }

  function unlock() {
    resumeSoundOutput();
    for (const entry of active.values()) {
      if (entry.status === "blocked" && !entry.voice.paused) {
        entry.driver?.play();
      }
    }
  }

  const reanchor = (entry: Active) => {
    const { driver, voice, anchor } = entry;
    if (!driver || voice.startedAt !== undefined || active.get(voice.id) !== entry) {
      return;
    }
    const next = Math.round(Date.now() - driver.time() * 1_000);
    const loopMs = voice.loop ? (driver.duration() ?? 0) * 1_000 : 0;
    const moved = anchor === null ? Infinity : Math.abs(next - anchor);
    const drift = loopMs > 0 ? Math.min(moved % loopMs, loopMs - (moved % loopMs)) : moved;
    if (anchor === null || drift > SAME_ANCHOR_MS) {
      entry.anchor = next;
      publish();
    }
  };

  const driverFor = async (entry: Active): Promise<SoundDriver | null> => {
    const { source } = entry.voice;
    const events = {
      onStatus: (status: VoiceStatus) => changeStatus(entry, status),
      onAnchor: () => reanchor(entry),
      onReady: () => align(entry),
    };
    if (source.type === "youtube") {
      return openYoutubeDriver(source.videoId, events);
    }
    if (source.type === "url") {
      return openMediaDriver(source.url, false, events);
    }
    const url = await soundFileUrl(source.id, source.asset, fetchMissing);
    return url === null || active.get(entry.voice.id) !== entry
      ? null
      : openMediaDriver(url, true, events);
  };

  const start = (entry: Active) => {
    entry.driver?.play();
    moveLevel(entry, levelOf(entry), entry.fadeInMs);
  };

  const open = async (voice: SoundVoice, fadeInMs: number) => {
    const entry: Active = {
      voice,
      driver: null,
      status: voice.paused ? "paused" : "loading",
      anchor: null,
      seekedAt: 0,
      fadeInMs,
      warnedEnding: false,
      leaving: false,
      level: 0,
    };
    active.set(voice.id, entry);
    const driver = await driverFor(entry);
    if (active.get(voice.id) !== entry) {
      driver?.close();
      return;
    }
    if (!driver) {
      changeStatus(entry, "error");
      return;
    }
    entry.driver = driver;
    driver.setLoop(entry.voice.loop);
    if (!entry.voice.paused) {
      start(entry);
    }
  };

  const remove = (entry: Active, fadeMs: number) => {
    active.delete(entry.voice.id);
    clearTimeout(entry.pauseTimer);
    const { driver } = entry;
    if (driver) {
      driver.setLevel(0, fadeMs);
      setTimeout(driver.close, entry.status === "playing" ? fadeMs + 50 : 0);
    }
  };

  const finishesAlone = ({ voice, driver, status }: Active) => {
    const duration = driver?.duration();
    return (
      voice.startedAt !== undefined &&
      !voice.loop &&
      status === "playing" &&
      driver !== null &&
      !!duration &&
      duration - driver.time() < LET_FINISH_SECONDS
    );
  };

  const update = (entry: Active, voice: SoundVoice) => {
    const before = entry.voice;
    entry.voice = voice;
    entry.leaving = false;
    if (before.loop !== voice.loop) {
      entry.driver?.setLoop(voice.loop);
    }
    if (before.paused !== voice.paused) {
      clearTimeout(entry.pauseTimer);
      if (voice.paused) {
        moveLevel(entry, 0, PAUSE_FADE_MS);
        entry.pauseTimer = setTimeout(() => entry.driver?.pause(), PAUSE_FADE_MS);
        entry.anchor = null;
        entry.status = "paused";
      } else {
        entry.fadeInMs = PAUSE_FADE_MS;
        entry.status = "loading";
        start(entry);
      }
    }
    if (before.startedAt !== voice.startedAt) {
      entry.seekedAt = 0;
      align(entry);
    }
  };

  return {
    apply(voices: readonly SoundVoice[], next: ApplyOptions) {
      options = next;
      const wanted = new Map(voices.map((voice) => [voice.id, voice]));
      const added = voices.filter(({ id, source }) => {
        const entry = active.get(id);
        return !entry || !sameSource(entry.voice.source, source);
      });
      const leaving = [...active.values()].filter(({ voice }) => !wanted.has(voice.id));
      const crossfades = ({ kind }: SoundVoice) =>
        isBackground(kind) &&
        added.some((voice) => voice.kind === kind) &&
        leaving.some(({ voice }) => voice.kind === kind);
      const fadeFor = (voice: SoundVoice) =>
        crossfades(voice) ? next.fade * 1_000 : QUICK_FADE_MS;
      const fades = new Map(
        [...added, ...leaving.map(({ voice }) => voice)].map((voice) => [voice, fadeFor(voice)]),
      );
      for (const entry of leaving) {
        if (finishesAlone(entry)) {
          entry.leaving = true;
        } else {
          remove(entry, fades.get(entry.voice) ?? QUICK_FADE_MS);
        }
      }
      for (const voice of added) {
        const replaced = active.get(voice.id);
        if (replaced) {
          remove(replaced, QUICK_FADE_MS);
        }
        void open(voice, isBackground(voice.kind) ? (fades.get(voice) ?? 0) : 0);
      }
      for (const voice of voices) {
        const entry = active.get(voice.id);
        if (entry && entry.voice !== voice && !added.includes(voice)) {
          update(entry, voice);
        }
      }
      refreshDucking();
      refreshLevels(LEVEL_FADE_MS);
      keepTicking();
      publish();
    },
    setOutput(next: SoundOutputLevels) {
      output = next;
      refreshLevels(LEVEL_FADE_MS);
    },
    seek(id: string, seconds: number) {
      const entry = active.get(id);
      if (entry?.driver) {
        entry.warnedEnding = false;
        entry.driver.seek(seconds);
      }
    },
    position(id: string) {
      const driver = active.get(id)?.driver;
      return driver ? { time: driver.time(), duration: driver.duration() } : null;
    },
    retry(id: string) {
      const entry = active.get(id);
      if (entry?.status === "error") {
        const voice = entry.voice;
        remove(entry, 0);
        void open(voice, 0);
        publish();
      }
    },
    unlock,
    getState: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    onEvent(listener: (event: SoundEvent) => void) {
      eventListeners.add(listener);
      return () => {
        eventListeners.delete(listener);
      };
    },
  };
}
